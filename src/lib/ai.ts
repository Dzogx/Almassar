/**
 * استدعاء Claude API لتوليد محتوى تربوي
 * يُستخدم من قبل وحدة المساعد الذكي (AI Assistant Module)
 */
export async function callClaude(
  prompt: string,
  systemPrompt?: string
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY غير مُعرّف في متغيرات البيئة");
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      system:
        systemPrompt ??
        "أنت مساعد بيداغوجي للأستاذ في مادة الاجتماعيات (تاريخ، جغرافيا، تربية مدنية) بالمنظومة التربوية الجزائرية. هدفك مساعدة الأستاذ وليس استبداله. قدّم محتوى واضحًا، منظمًا، وقابلاً للتعديل، يحترم المنهاج الرسمي والمقاربة بالكفاءات.",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`خطأ في استدعاء الذكاء الاصطناعي: ${res.status} ${errText}`);
  }

  const data = await res.json();

  const textBlock = data.content?.find((b: any) => b.type === "text");
  return textBlock?.text ?? "";
}
