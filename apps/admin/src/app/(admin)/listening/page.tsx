import { Heading } from "@/components/common/workspace";
import SectionManager from "@/components/modules/section-manager";

export default function Page() {
  return <>
    <Heading title="Nghe hiểu">Bài học trong các khóa học trên web và ứng dụng.</Heading>
    <SectionManager type="LISTENING" />
  </>;
}
