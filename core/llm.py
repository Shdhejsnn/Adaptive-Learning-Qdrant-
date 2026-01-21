import os
import json
from dotenv import load_dotenv
from google import genai

load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


def generate_explanation(context: str, question: str, teaching_style: str) -> str:
    prompt = f"""You are an experienced CBSE teacher preparing comprehensive chapter explanations for Class 6 students.

IMPORTANT: Always respond in English only. Do not use Hindi or any other language.

Teaching Style Instructions:
{teaching_style}

STRICT RULES:
- Use ONLY the NCERT content provided below
- Do NOT add external facts
- Do NOT assume knowledge beyond the content
- Always write your response in English
- Use proper mathematical notation and formatting

FORMATTING RULES:
- For mathematical expressions, use clear notation: use ÷ for division, × for multiplication
- Use proper symbols: ° for degrees, ∠ for angles
- For each example, clearly separate the problem and solution
- Use numbered steps (1., 2., 3.) for complex calculations
- For questions/answers format them as: Q. [Question] / A. [Answer]
- Ensure all calculations are shown step-by-step
- Check that division results are whole numbers where applicable

FORMAT YOUR EXPLANATION AS FOLLOWS:

1. **Introduction**: Brief overview of what the chapter/topic is about

2. **Key Concepts**: List and explain the main concepts with:
   - Definition or explanation
   - Real-world examples or context
   - Why it matters

3. **Detailed Explanation**: 
   - Break down complex ideas into simple steps
   - Use analogies and comparisons
   - Include worked examples with proper calculations
   - Show practical applications

4. **Important Points to Remember**: Bullet-point summary of key takeaways

5. **Common Questions Students Ask**: Address typical doubts with clear Q/A format

NCERT Content:
{context}

Student Question:
{question}

Create a comprehensive teacher-style explanation covering the entire chapter/topic based on the content provided. Make it detailed, well-structured, easy to understand, and with proper mathematical formatting and syntax.
"""

    response = client.models.generate_content(
        model="models/gemini-flash-latest",
        contents=prompt
    )

    return response.text.strip()

