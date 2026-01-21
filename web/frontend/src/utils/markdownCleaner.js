/**
 * Cleans markdown text to remove problematic syntax patterns
 * that might appear in raw LLM output
 */
export function cleanMarkdown(text) {
  if (!text) return text;

  let cleaned = text;

  // Remove raw LaTeX delimiters that might appear as text
  // But keep legitimate markdown code blocks
  cleaned = cleaned.replace(/\|\|\|/g, '');
  cleaned = cleaned.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)');
  
  // Clean up stray braces that might be LaTeX remnants
  cleaned = cleaned.replace(/\{([^}]*frac[^}]*)\}/g, '($1)');
  
  // Remove excessive line breaks (more than 2 consecutive)
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  // Clean up common formatting artifacts
  cleaned = cleaned.replace(/```\s*\n\s*```/g, ''); // Empty code blocks

  return cleaned.trim();
}
