import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { message, history, context } = await request.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'الرسالة مطلوبة' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    // Optional live school-data context supplied by the client so the
    // assistant can answer concrete questions ("كم عدد الطلاب؟")
    // instead of generic replies. Kept compact to stay token-efficient.
    let contextBlock = '';
    if (context && typeof context === 'object') {
      const lines: string[] = [];
      if (typeof context.studentsCount === 'number') lines.push(`- عدد الطلاب: ${context.studentsCount}`);
      if (typeof context.teachersCount === 'number') lines.push(`- عدد المعلمين: ${context.teachersCount}`);
      if (typeof context.classesCount === 'number') lines.push(`- عدد الفصول: ${context.classesCount}`);
      if (typeof context.examsCount === 'number') lines.push(`- عدد الامتحانات المسجلة: ${context.examsCount}`);
      if (typeof context.avgScore === 'number' && context.avgScore > 0) lines.push(`- متوسط الدرجات: ${Math.round(context.avgScore)}`);
      if (typeof context.attendanceRate === 'number' && context.attendanceRate > 0) lines.push(`- نسبة الحضور: ${context.attendanceRate}%`);
      if (Array.isArray(context.classList) && context.classList.length > 0) {
        lines.push(`- الفصول: ${context.classList.slice(0, 8).join('، ')}`);
      }
      if (Array.isArray(context.topStudents) && context.topStudents.length > 0) {
        lines.push(`- أفضل الطلاب (حسب الدرجات): ${context.topStudents.slice(0, 5).join('، ')}`);
      }
      if (lines.length > 0) {
        contextBlock = `\n\nبيانات المدرسة الحالية من قاعدة البيانات:\n${lines.join('\n')}\n\nاستخدم هذه البيانات عند الإجابة عن أسئلة الإحصائيات أو الأرقام، ولا تخترع أرقاماً غير موجودة هنا.`;
      }
    }

    const systemPrompt = `أنت المساعد الذكي لنظام AuraLab لإدارة المدارس. أنت تساعد في:
- تحليل أداء الطلاب وتقديم توصيات
- إدارة الفصول والجلسات
- مراقبة الحضور والتفاعل
- تقديم رؤى وتقارير للمدرسين والإدارة
- اقتراح تدخلات تعليمية بناءً على البيانات

أجب باللغة العربية دائماً. كن مهنياً ومفيداً. قدم إجابات منظمة ومحددة.
إذا طُلب منك تحليل، استخدم البيانات المتاحة لتقديم رؤى عملية.${contextBlock}`;

    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [
      { role: 'system', content: systemPrompt },
    ];

    // Add conversation history (last 10 messages for context)
    if (history && Array.isArray(history)) {
      const recentHistory = history.slice(-10);
      for (const msg of recentHistory) {
        messages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content,
        });
      }
    }

    // Add current message
    messages.push({ role: 'user' as const, content: message });

    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: 'disabled' },
    });

    const response = completion.choices[0]?.message?.content;

    if (!response) {
      return NextResponse.json({
        response: 'عذراً، لم أتمكن من معالجة طلبك. يرجى المحاولة مرة أخرى.',
      });
    }

    return NextResponse.json({ response });
  } catch (error) {
    console.error('AI Chat error:', error);
    return NextResponse.json(
      {
        response: 'عذراً، حدث خطأ في النظام. يرجى المحاولة مرة أخرى لاحقاً.',
      },
      { status: 500 }
    );
  }
}
