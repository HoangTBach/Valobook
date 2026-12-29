"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { routes } from "@/constants/routes";
import { chargeLabels } from "@/utils/management";
import { sides } from "@/utils/lineups";
import type { Entry } from "@/types/management";
import type { Agent } from "@/types/agent";
import NotFound from "@/app/not-found";
import { useMaps } from "../maps/MapProvider";
import { useLineups } from "../lineups/LineupProvider";
import { GuidePhoto } from "../admin/Guide";
import Icon from "../ui/Icon";
import { useAgents } from "./AgentProvider";
import { AgentStatus, AgentArt, Pager } from "./AgentParts";
import AbilityIcon from "./AbilityIcon";
import s from "./Agents.module.css";
import d from "./AgentDetail.module.css";
export default function AgentDetail() {
  const { slug } = useParams<{ slug: string }>();
  const roster = useAgents(),
    lib = useLineups();
  if (lib.loading || roster.loading || roster.problem || lib.problem)
    return <AgentStatus />;
  const agent = roster.visible.find((a) => a.slug === slug);
  return agent ? (
    <Profile
      key={slug}
      a={agent}
      rows={lib.published.filter((r) => r.agentSlug === slug)}
    />
  ) : (
    <NotFound />
  );
}
function Profile({ a, rows }: { a: Agent; rows: Entry[] }) {
  const { visible, image } = useMaps();
  const [skill, pick] = useState(""),
    [map, filter] = useState(""),
    [side, team] = useState(""),
    [page, go] = useState(1);
  const choices = rows.filter((r) => !skill || r.key === skill);
  const maps = visible
    .map((m) => ({
      ...m,
      total: choices.filter((r) => r.mapSlug === m.slug).length,
    }))
    .filter((m) => m.total)
    .sort((x, y) => y.total - x.total);
  const filtered = choices.filter(
    (r) => (!map || map === r.mapSlug) && (!side || side === r.side),
  );
  const current = Math.min(page, Math.ceil(filtered.length / 3) || 1);
  const featured =
    skill ||
    (rows.length && rows.every((r) => r.key === rows[0].key)
      ? rows[0].key
      : "");
  const ability = a.skills.find((k) => k.key === featured);
  function change(key: string) {
    pick(key);
    go(1);
    filter("");
    team("");
  }
  return (
    <section className={s.page + " " + d.page}>
      <header className={s.head}>
        <h1>{a.name}</h1>
        <Link className={d.change} href={routes.agents}>
          <Icon name="back" size={16} />
          Đổi đặc vụ
        </Link>
      </header>
      <div className={d.layout}>
        <div className={d.profile}>
          <div className={d.poster}>
            <AgentArt a={a} />
            <div>
              {["sova", "brimstone"].includes(a.slug) && (
                <Image
                  alt=""
                  width={24}
                  height={24}
                  unoptimized
                  src={"/images/skills/" + a.slug + "-role.png"}
                />
              )}
              {a.role}
              {a.country && <span>· {a.country}</span>}
            </div>
          </div>
          <section className={d.skills}>
            <h2>
              Bộ kỹ năng <small>Phím mặc định</small>
            </h2>
            {a.skills.map((k) => (
              <button
                key={k.key}
                type="button"
                data-feature={featured === k.key}
                aria-pressed={skill === k.key}
                onClick={() => change(skill === k.key ? "" : k.key)}
              >
                <span>
                  <AbilityIcon
                    slug={a.slug}
                    code={k.key}
                    skill={k.skill}
                    size={28}
                  />
                </span>
                <span>
                  <strong>
                    {k.skill}
                    <kbd>{k.key}</kbd>
                  </strong>
                  <span>{k.description || k.suggestedAction}</span>
                </span>
              </button>
            ))}
          </section>
        </div>
        <section className={d.results}>
          <div className={d.title}>
            <div>
              <h2>Lineup theo bản đồ</h2>
              <p>
                {choices.length} lineup · {maps.length} bản đồ
              </p>
            </div>
            {ability && (
              <button onClick={() => change(skill ? "" : ability.key)}>
                <AbilityIcon
                  slug={a.slug}
                  code={ability.key}
                  skill={ability.skill}
                  size={18}
                />
                {ability.skill}
                <kbd>{ability.key}</kbd>
                {skill && <Icon name="close" size={14} />}
              </button>
            )}
          </div>
          <div className={d.maps} key={skill}>
            {[{ name: "Tất cả", slug: "", total: choices.length }, ...maps].map(
              (m) => (
                <button
                  key={m.slug}
                  aria-label={m.name}
                  aria-pressed={map === m.slug}
                  onClick={() => {
                    filter(m.slug);
                    go(1);
                  }}
                >
                  {m.slug ? (
                    <Image src={image(m.slug)} unoptimized fill alt="" />
                  ) : (
                    <Icon name="tiles" size={22} />
                  )}
                  <b>{m.total}</b>
                  <span>
                    <span>{m.name}</span>
                    {m.slug === map && <Icon name="check" size={16} />}
                  </span>
                </button>
              ),
            )}
          </div>
          <div className={d.teams}>
            <div className={s.pills} role="group" aria-label="Phe">
              {["", "atk", "def"].map((k) => (
                <button
                  key={k}
                  aria-pressed={side === k}
                  onClick={() => {
                    team(k);
                    go(1);
                  }}
                >
                  {k && (
                    <Icon name={k === "atk" ? "attack" : "defense"} size={15} />
                  )}
                  {sides[k] || "Cả hai phe"}
                </button>
              ))}
            </div>
            <span>{filtered.length} kết quả</span>
          </div>
          <div className={d.list}>
            {filtered.slice((current - 1) * 3, current * 3).map((r) => {
              const photo = r.steps.findLast((k) => k.image);
              return (
                <Link
                  key={r.id}
                  className={d.row}
                  href={routes.lineup(r.slug) + "?agent=" + a.slug}
                  prefetch={false}
                >
                  <span className={d.photo}>
                    {photo ? (
                      <GuidePhoto step={photo} cover />
                    ) : (
                      <Image unoptimized fill src={image(r.mapSlug)} alt="" />
                    )}
                    <small>
                      <Icon name="maps" size={13} />
                      {r.map}
                    </small>
                  </span>
                  <div>
                    <h3>{r.goal}</h3>
                    <span className={d.path}>
                      <Icon name="pin" size={14} />
                      {r.fromPos}
                      <Icon name="route" size={15} />
                      <Icon name="flag" size={14} />
                      {r.toPos}
                    </span>
                    <span className={d.tags}>
                      <span data-side={r.side}>
                        <Icon
                          name={r.side === "atk" ? "attack" : "defense"}
                          size={14}
                        />
                        {sides[r.side]}
                      </span>
                      {r.charge !== null ? (
                        <>
                          <span>
                            <Icon name="charge" size={16} />
                            {chargeLabels[r.charge]}
                          </span>
                          <span>
                            <Icon name="bounce" size={15} />
                            {r.bounces ? r.bounces + " lần nảy" : "Không nảy"}
                          </span>
                        </>
                      ) : (
                        <span>
                          <Icon name="stand" size={15} />
                          {r.action}
                        </span>
                      )}
                    </span>
                  </div>
                  <span className={d.next}>
                    <Icon name="right" />
                  </span>
                </Link>
              );
            })}
            {!filtered.length && (
              <div className={s.state}>
                {rows.length
                  ? "Không có lineup phù hợp."
                  : "Chưa có lineup cho " + a.name + "."}
                {!!(skill || map || side) && (
                  <button onClick={() => change("")}>Xóa bộ lọc</button>
                )}
              </div>
            )}
          </div>
          <Pager
            size={3}
            total={filtered.length}
            page={current}
            go={go}
            label="lineup"
          />
        </section>
      </div>
    </section>
  );
}
