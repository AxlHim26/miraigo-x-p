"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Heading, Switcher, QueryState, Empty } from "@/components/common/workspace";
import SectionManager from "@/components/modules/section-manager";
import { booksQuery } from "@/lib/resources";

function Books() {
  const books = useQuery(booksQuery);
  return <>
    <QueryState query={books} />
    <div className="admin-panel divide-y">
      {books.data?.map(book => <div className="row" key={book.id}>
        <span className="badge">{book.level}</span>
        <strong className="flex-1">{book.title}</strong>
        <span className="secondary">{book.isActive ? "Đang dùng" : "Đã ẩn"}</span>
      </div>)}
      {books.data?.length === 0 && <Empty>Máy chủ chưa có giáo trình ngữ pháp.</Empty>}
    </div>
  </>;
}

export default function GrammarPage() {
  const [index, setIndex] = useState(0);
  return <>
    <Heading title="Ngữ pháp">Danh mục mẫu câu tích hợp sẵn trong X-P được quản lý riêng với bài học trong khóa học.</Heading>
    <Switcher labels={["Bài trong khóa học", "Giáo trình trên máy chủ"]} current={index} select={setIndex}/>
    {index === 0 ? <SectionManager type="GRAMMAR"/> : <Books/>}
  </>;
}
