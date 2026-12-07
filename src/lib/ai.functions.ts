import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AgentRunResult = { ok: boolean; output: string; error?: string; logId?: string };

export const runAgent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ agentCode: z.string().min(2).max(8), requestId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data, context }): Promise<AgentRunResult> => {
    const { supabase, userId } = context;
    const { runModel, describeAiError, AI_MODEL } = await import("./ai.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: agent }, { data: roles }] = await Promise.all([
      supabase.from("ai_agents").select("*").eq("code", data.agentCode).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    if (!agent) return { ok: false, output: "", error: "Agent not found" };
    if (!agent.enabled) return { ok: false, output: "", error: "This agent is disabled by an administrator" };
    const myRoles = (roles ?? []).map((r) => r.role as string);
    if (!agent.allowed_roles.some((r) => myRoles.includes(r))) return { ok: false, output: "", error: "You are not allowed to run this agent" };

    let context_text = "";
    if (data.requestId) {
      // Read through the caller's session so access rules decide what the agent may see.
      const { data: req } = await supabase
        .from("service_requests")
        .select("ref_code, task_code, title, requirements, urgency, priority, status, sla_due, progress, checklist, missing_documents, created_at, services(name, description, required_documents, sla_days)")
        .eq("id", data.requestId)
        .maybeSingle();
      if (!req) return { ok: false, output: "", error: "Request not found" };
      const [{ data: docs }, { data: history }, { data: msgs }] = await Promise.all([
        supabase.from("documents").select("file_name, doc_type, kind, status").eq("request_id", data.requestId),
        supabase.from("status_history").select("from_status, to_status, created_at").eq("request_id", data.requestId).order("created_at"),
        supabase.from("request_messages").select("author_role, body, created_at").eq("request_id", data.requestId).order("created_at").limit(30),
      ]);
      context_text += `SERVICE REQUEST\n${JSON.stringify(req, null, 1)}\n\nDOCUMENTS\n${JSON.stringify(docs ?? [])}\n\nSTATUS HISTORY\n${JSON.stringify(history ?? [])}\n\nMESSAGES\n${JSON.stringify(msgs ?? [])}\n`;
      if (data.agentCode === "A04" && myRoles.includes("admin")) {
        const [{ data: vendors }, { data: loads }] = await Promise.all([
          supabase.from("vendors").select("id, full_name, category, expertise, experience_years, availability, max_capacity, rating, verification_status"),
          supabase.rpc("vendor_workloads"),
        ]);
        context_text += `\nPROFESSIONALS\n${JSON.stringify(vendors ?? [])}\n\nWORKLOADS\n${JSON.stringify(loads ?? [])}\n`;
      }
    } else {
      context_text = "No specific request was selected. Give a short general readiness summary for this agent's role.";
    }

    const started = Date.now();
    const { data: log } = await supabaseAdmin
      .from("ai_execution_logs")
      .insert({ agent_code: agent.code, request_id: data.requestId, triggered_by: userId, model: AI_MODEL, input: { request_id: data.requestId }, status: "running" })
      .select("id")
      .single();

    try {
      const output = await runModel(
        `You are "${agent.name}" on a professional services platform in India (accounting, GST, income tax, company law, legal). ${agent.instructions}\nRespond in concise Markdown with short headings and bullet points. Never invent facts that are not in the context. End with a line "Human review required:" stating what a person must confirm.`,
        context_text,
      );
      const validation = output.length > 40 ? "passed" : "short_output";
      if (log) {
        await supabaseAdmin.from("ai_execution_logs").update({ status: "success", output: { text: output }, validation, duration_ms: Date.now() - started }).eq("id", log.id);
      }
      if (data.agentCode === "A01" && data.requestId) {
        await supabaseAdmin.from("service_requests").update({ ai_summary: { text: output, agent: "A01", at: new Date().toISOString() } }).eq("id", data.requestId);
      }
      return { ok: true, output, ...(log ? { logId: log.id } : {}) };
    } catch (e) {
      console.error("AI agent run failed", e);
      const msg = describeAiError(e);
      if (log) await supabaseAdmin.from("ai_execution_logs").update({ status: "failed", error: msg, duration_ms: Date.now() - started }).eq("id", log.id);
      return { ok: false, output: "", error: msg };
    }
  });
