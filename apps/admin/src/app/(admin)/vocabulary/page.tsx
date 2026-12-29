"use client";

import { useState } from "react";
import { Heading, Switcher } from "@/components/common/workspace";
import SectionManager from "@/components/modules/section-manager";
import { Community, VocabCourses } from "@/components/modules/vocabulary";

export default function VocabularyPage() {
  const [index, setIndex] = useState(0);
  return <>
    <Heading title="Từ vựng">Tra cứu bộ từ công khai và quản lý nội dung học từ vựng.</Heading>
    <Switcher current={index} select={setIndex} labels={["Bộ từ cộng đồng", "Kho từ & nhập Excel", "Bài trong khóa học"]}/>
    {index === 0 ? <Community/> : index === 1 ? <VocabCourses/> : <SectionManager type="VOCABULARY"/>}
  </>;
}
