import { DomainCurriculumView } from "@/components/curriculum/DomainCurriculumView";
import { MathDiagnosticCard } from "@/components/math/MathDiagnosticCard";

export default function MathAcademyPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <MathDiagnosticCard />
      <DomainCurriculumView
        domainFilter="math"
        pageTitle="آکادمی جامع ریاضیات فیزیک (۱۰ فصل کامل)"
        pageSubtitle="آموزش از صفر بدون بدیهی فرض کردن هیچ پیش‌نیازی: از جبر پایه، توابع، مثلثات و بردارها تا مشتق، انتگرال، معادلات دیفرانسیل و ریاضیات پیشرفته المپیادی — متصل به کاربرد واقعی در فیزیک."
      />
    </div>
  );
}
