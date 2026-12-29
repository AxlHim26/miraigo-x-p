"use client";

import { useQuery } from "@tanstack/react-query";
import { Heading, Empty, QueryState } from "@/components/common/workspace";
import { leaderboardQuery, tasksQuery } from "@/lib/resources";

function date(value: string) {
  return value.split("-").reverse().join("/");
}

export default function Leaderboard() {
  const ranks = useQuery(leaderboardQuery);
  const tasks = useQuery(tasksQuery);
  return <>
    <Heading title="Bảng xếp hạng XP" action={<button className="subtle" disabled={ranks.isFetching || tasks.isFetching}
      onClick={() => { ranks.refetch(); tasks.refetch(); }}>Làm mới</button>}>
      {ranks.data && <>Từ {date(ranks.data.weekStart)} đến {date(ranks.data.weekEnd)}</>}
    </Heading>
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
      <section className="admin-panel divide-y">
        <h2 className="heading p-5">Học viên dẫn đầu tuần</h2>
        <QueryState query={ranks}/>
        {ranks.data?.entries.map(row => <div className="row" key={row.username}>
          <span className="badge">#{row.rank}</span><span className="flex-1 font-medium">{row.username}</span>
          <strong className="text-blue-700">{row.xp.toLocaleString("vi-VN")} XP</strong>
        </div>)}
        {ranks.data?.entries.length === 0 && <Empty>Tuần này chưa có ai nhận XP.</Empty>}
      </section>
      <section className="admin-panel divide-y">
        <h2 className="heading p-5">Nhiệm vụ hằng ngày</h2>
        <QueryState query={tasks}/>
        {tasks.data?.tasks.map(task => <div key={task.code} className="row">
          <span className="flex-1">{task.title}</span>
          <strong className="text-blue-700">+{task.rewardXp} XP</strong>
        </div>)}
        {tasks.data?.tasks.length === 0 && <Empty>Chưa có nhiệm vụ.</Empty>}
      </section>
    </div>
  </>;
}
