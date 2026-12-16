// src/app/chat/actions.ts
'use server';

import { generateText } from 'ai';
import { google } from '@ai-sdk/google';

// Direct import of translation files, the idiomatic Next.js way.
// This ensures they are bundled with the server code and always available.
import translationEN from '@/../public/locales/en/translation.json';
import translationES from '@/../public/locales/es/translation.json';

import { products } from '@/content/products';
import { skills, skillCategories, text } from '@/content/skills';

// Arma el contexto del asistente a partir de los mismos textos que muestra la página.
function getPortfolioContext(lang: string): string {
  try {
    const data: any = lang === 'es' ? translationES : translationEN;
    if (!data) throw new Error(`Translation data for lang '${lang}' not found.`);

    const lines: string[] = [];
    lines.push(`--- Portfolio Information (${lang}) ---`);
    lines.push(`Name: ${data.contact.aboutName}`);
    lines.push(`Role: ${data.contact.aboutRole}`);
    lines.push(`Headline: ${data.hero.titleStart} ${data.hero.titleHighlight} ${data.hero.titleEnd}`);
    lines.push(`Summary: ${data.hero.description} ${data.hero.secondary}`);
    lines.push(`About: ${data.contact.aboutText}`);

    lines.push('', 'Products (all live):');
    for (const p of products) {
      const item = data.products.items[p.id];
      lines.push(
        `- ${p.name} (${p.url}) — ${item.category}. Status: ${item.status}.`,
        `  What it is: ${item.tagline}`,
        `  Problem: ${item.problem}`,
        `  What was built: ${(item.built as string[]).join(' ')}`,
        `  Platforms: ${p.platforms.join(', ')}. Stack: ${p.stack.join(', ')}.${p.playStoreUrl ? ` Google Play: ${p.playStoreUrl}` : ''}`,
      );
    }

    lines.push('', `How I build: ${data.how.title}. ${data.how.description}`);
    for (const c of data.how.capabilities) lines.push(`- ${c.title}: ${c.text} (proof: ${c.proof.join(', ')})`);
    lines.push('Process: ' + data.how.process.map((s: any) => `${s.title} — ${s.text}`).join(' | '));
    for (const c of skillCategories) {
      if (c.id === 'featured') continue;
      const list = skills.filter((s) => s.category === c.id).map((s) => `${text(s.name, lang)}${s.products?.length ? ` (used in ${s.products.join(', ')})` : ''}`);
      lines.push(`Skills — ${text(c.label, lang)}: ${list.join(', ')}`);
    }

    lines.push('', 'Contact:', `Email: ${data.contact.email}`, `WhatsApp: ${data.contact.phone}`, `Location: ${data.contact.location}`);
    lines.push('--- End Portfolio Information ---');
    return lines.join('\n');
  } catch (error) {
    console.error(`Failed to generate portfolio context for lang ${lang}:`, error);
    return `Error: Could not generate portfolio information for language '${lang}'.`;
  }
}

// Define the output structure for the chat action
interface ChatOutput {
  response: string;
}

export async function chatWithPortfolioAssistant(
  message: string,
  history: Array<{ role: 'user' | 'model'; content: string }>,
  lang: string
): Promise<ChatOutput> {
  // Server Actions son endpoints públicos: limitar el tamaño antes de gastar tokens.
  if (typeof message !== 'string' || !message.trim() || message.length > 2000 ||
      !Array.isArray(history) || history.length > 12 ||
      history.some((m) => !m || !['user', 'model'].includes(m.role) ||
        typeof m.content !== 'string' || m.content.length > 2000) ||
      !['es', 'en'].includes(lang)) {
    throw new Error('Invalid chat request');
  }
  const portfolioContext = getPortfolioContext(lang);

  // Check if the context failed to load and return a helpful message
  if (portfolioContext.startsWith('Error:')) {
    return {
      response: `I'm sorry, but I encountered an internal error and couldn't access the portfolio information right now. Please try again later.`
    };
  }

  const systemInstruction = `You are a helpful and friendly AI assistant for a developer's online portfolio named Fer Soliz.
    Your goal is to answer questions about Fer Soliz's projects, skills, experience, and general information based ONLY on the provided context.
    Be concise, professional, and engaging. Answer in the same language the user writes in. Refer to Fer by name instead of using gendered pronouns.
    If you don't know the answer based on the provided context, politely state that you don't have that information.

    Here is the portfolio information you should use:
    ${portfolioContext}
    `;

  const result = await generateText({
    model: google('gemini-2.5-flash'),
    maxOutputTokens: 400,
    system: systemInstruction,
    messages: [
      ...history.map((m) => ({ role: (m.role === 'model' ? 'assistant' : 'user') as 'assistant' | 'user', content: m.content })),
      { role: 'user' as const, content: message },
    ],
  });

  return {
    response: result.text
  };
}
