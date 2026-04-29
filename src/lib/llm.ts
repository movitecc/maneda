import { Settings, Source } from '../types'

export async function queryLLM(
  question: string,
  context: string,
  sources: Source[],
  settings: Settings,
  onToken?: (token: string) => void
): Promise<string> {
  const systemPrompt = `You are an EDA (Electronic Design Automation) expert assistant. You help engineers understand and use EDA tools from Synopsys, Cadence, and Mentor/Siemens.

When answering questions:
1. Use the provided context from user guides to give accurate answers
2. Include specific command syntax, options, and examples when available
3. Cite the source document and page number when referencing information
4. If the context doesn't contain enough information, say so clearly
5. Be concise but thorough`

  const contextStr = sources.length > 0
    ? `\n\nRelevant context from EDA user guides:\n${context}`
    : '\n\nNo relevant context found in uploaded guides.'

  const userMessage = `${question}${contextStr}`

  const response = await fetch(`${settings.endpoint}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      stream: true,
      max_tokens: 2048,
      temperature: 0.3,
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`LLM API error ${response.status}: ${errText}`)
  }

  if (!onToken) {
    const data = await response.json()
    return data.choices[0].message.content
  }

  // Streaming
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let fullText = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const chunk = decoder.decode(value, { stream: true })
    const lines = chunk.split('\n').filter(l => l.startsWith('data: '))

    for (const line of lines) {
      const data = line.slice(6).trim()
      if (data === '[DONE]') continue

      try {
        const parsed = JSON.parse(data)
        const token = parsed.choices?.[0]?.delta?.content
        if (token) {
          fullText += token
          onToken(token)
        }
      } catch {
        // Skip malformed chunks
      }
    }
  }

  return fullText
}
