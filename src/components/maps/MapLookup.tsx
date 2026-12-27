"use client";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { Map as MapIcon } from "lucide-react";
import { routes } from "@/constants/routes";
import { lookupSpots } from "@/utils/maps";
import type { Entry } from "@/types/management";
import type { MapRecord } from "@/types/map";
import { useSaved } from "@/hooks/useSaved";
import { useLineups } from "../lineups/LineupProvider";
import NotFound from "@/app/not-found";
import { useMaps } from "./MapProvider";
import { LoadingMaps } from "./MapLibrary";
import { mapUrl } from "@/lib/supabase/maps";
import { Preview, GuidePhoto } from "../admin/Guide";
import ListFilter from "../ui/ListFilter";
import Icon from "../ui/Icon";
import RadarBoard from "./RadarBoard";
import m from "./Maps.module.css";
import s from "./MapLookup.module.css";

type Endpoint = "from" | "to";
export default function MapLookup() {
  const { slug } = useParams<{ slug: string }>();
  const { visible } = useMaps();
  const { published, loading, problem } = useLineups();
  if (loading || problem) return <LoadingMaps />;
  const map = visible.find((m) => m.slug === slug);
  if (!map) return <NotFound />;
  // Tên ghim có thể cập nhật trước khi danh sách lineup tải lại.
  const names = new Map(
    map.positions.filter((p) => p.enabled).map((p) => [p.id, p.name]),
  );
  const rows = published
    .filter((row) => row.mapSlug === slug)
    .map((row) => ({
      ...row,
      fromPos: names.get(row.from_position_id ?? "") ?? row.fromPos,
      toPos: names.get(row.to_position_id ?? "") ?? row.toPos,
    }));
  return <Lookup key={map.id} map={map} rows={rows} />;
}

function Lookup({ map, rows }: { map: MapRecord; rows: Entry[] }) {
  const [side, setSide] = useState<Endpoint>("from");
  const [selected, select] = useState("");
  const [agent, setAgent] = useState("");
  const [skill, setSkill] = useState("");
  const [team, setTeam] = useState("");
  const [view, show] = useState<Entry>();
  const list = useRef<HTMLDivElement>(null);
  const { ids, toggle } = useSaved();
  const matches = (r: Entry) =>
    (!agent || agent === r.agent) &&
    (!skill || skill === r.skill) &&
    (!team || team === r.side);
  const groups = lookupSpots(map.positions, rows, side, matches);
  const spots = [...groups.values()];
  const current = groups.get(selected);
  const results = current ? current.rows : rows.filter(matches);
  const hasFilters = !!(agent || skill || team);
  const markers = map.positions.filter((point) => point.enabled);
  const enabledCount = markers.length;
  if (current?.custom && current.point) {
    markers.push({
      ...current.point,
      id: current.id,
      name: current.name,
      enabled: true,
      aliases: [],
      site: "Chung",
    });
  }
  const counts = Object.fromEntries(spots.map((p) => [p.id, p.rows.length]));
  function scrollResults() {
    list.current?.scrollTo({ top: 0 });
  }
  function reset() {
    select("");
    scrollResults();
  }
  function choose(value: string) {
    select(value === selected ? "" : value);
    scrollResults();
  }
  const unique = (values: string[]) => [...new Set(values)].sort();
  const count = map.sites.filter((v) => v !== "Mid").length;
  return (
    <section className={s.page}>
      <header className={s.heading}>
        <Image
          src={mapUrl(map.image)}
          width={99}
          height={62}
          alt=""
          unoptimized
          loading="eager"
        />
        <div>
          <h1>{map.name}</h1>
          <p>
            {count} site <span>·</span> {rows.length} lineup
          </p>
        </div>
        <Link href={routes.maps}>
          <Icon name="maps" size={17} /> Đổi bản đồ
        </Link>
      </header>
      <div className={s.columns}>
        <section
          className={m.canvasCol + " " + s.board}
          aria-label="Tra cứu vị trí"
          data-side={side}
        >
          <div className={m.panel}>
            <h2>
              <MapIcon aria-hidden />
              Minimap <span className={m.refName}>{map.name}</span>
            </h2>
            <RadarBoard
              src={mapUrl(map.minimap)}
              points={markers}
              counts={counts}
              selected={selected}
              onSelect={(point) => choose(point.id)}
              toolbarStart={
                <span className={s.modes} role="group" aria-label="Loại vị trí">
                  {(["from", "to"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={side === v}
                      onClick={() => {
                        setSide(v);
                        if (current?.custom) select("");
                        scrollResults();
                      }}
                    >
                      <Icon name={v === "from" ? "pin" : "flag"} size={16} />
                      {v === "from" ? "Điểm đứng" : "Điểm đến"}
                    </button>
                  ))}
                </span>
              }
            >
              <div className={m.boardFoot + " " + s.legend}>
                {current ? (
                  <button className={s.clear} type="button" onClick={reset}>
                    <Icon name="reset" size={15} />
                    Bỏ chọn
                  </button>
                ) : (
                  <span className={s.key}>
                    <i /> Có lineup <i /> Chưa có
                  </span>
                )}
                {spots.length > 0 && (
                  <ListFilter
                    label="Tìm vị trí"
                    all="Tất cả vị trí"
                    options={spots.map((p) => ({
                      value: p.id,
                      label:
                        p.name +
                        (p.custom ? " · Riêng" : "") +
                        " (" +
                        p.rows.length +
                        ")",
                    }))}
                    value={current?.id ?? ""}
                    onChange={choose}
                  />
                )}
                <b>{enabledCount} vị trí</b>
              </div>
            </RadarBoard>
          </div>
        </section>
        <section className={s.results} aria-label="Lineup phù hợp">
          <div className={s.summary}>
            <h2>Lineup phù hợp</h2>
            <span aria-live="polite">{results.length}</span>
            {current ? (
              <button onClick={reset} title="Bỏ chọn vị trí">
                <span>
                  {side === "from" ? "Từ " : "Đến "}
                  {current.name}
                </span>
                <Icon name="close" size={14} />
              </button>
            ) : results.length > 2 ? (
              <button
                className={s.more}
                onClick={() =>
                  list.current?.scrollBy({
                    top: list.current.firstElementChild?.clientHeight ?? 270,
                    behavior: "smooth",
                  })
                }
              >
                Cuộn để xem thêm
                <Icon name="down" size={16} />
              </button>
            ) : null}
          </div>
          <div className={s.filters}>
            <ListFilter
              label="Đặc vụ"
              all="Tất cả đặc vụ"
              options={unique(rows.map((r) => r.agent))}
              value={agent}
              onChange={(v) => {
                setAgent(v);
                setSkill("");
                scrollResults();
              }}
            />
            <ListFilter
              label="Kỹ năng"
              all="Tất cả kỹ năng"
              options={unique(
                rows
                  .filter((r) => !agent || agent === r.agent)
                  .map((r) => r.skill),
              )}
              value={skill}
              onChange={(v) => {
                setSkill(v);
                scrollResults();
              }}
            />
            <ListFilter
              label="Tất cả phe"
              all="Tất cả phe"
              options={[
                { label: "Tấn công", value: "atk" },
                { label: "Phòng thủ", value: "def" },
              ]}
              value={team}
              onChange={(v) => {
                setTeam(v);
                scrollResults();
              }}
            />
          </div>
          <div className={s.outcomes} ref={list}>
            {results.map((row) => {
              const photo = row.steps[2]?.image
                ? row.steps[2]
                : row.steps.findLast((step) => !!step.image);
              return (
                <article key={row.id}>
                  <button
                    type="button"
                    className={s.result}
                    onClick={() => show(row)}
                  >
                    <span className={s.photo}>
                      {photo ? (
                        <GuidePhoto step={photo} cover />
                      ) : (
                        <Image
                          alt=""
                          fill
                          unoptimized
                          src={mapUrl(map.image)}
                        />
                      )}
                    </span>
                    <span className={s.info}>
                      <Image
                        width={70}
                        height={82}
                        alt=""
                        unoptimized
                        src={"/images/agents/" + row.agentSlug + ".webp"}
                      />
                      <span className={s.copy}>
                        <span className={s.agent}>
                          <strong>{row.agent}</strong> ·{" "}
                          <span>{row.skill}</span>
                          <i
                            aria-label={
                              row.side === "atk" ? "Tấn công" : "Phòng thủ"
                            }
                            data-atk={row.side === "atk"}
                          >
                            <Icon
                              name={row.side === "atk" ? "attack" : "defense"}
                              size={16}
                            />
                          </i>
                        </span>
                        <strong className={s.goal}>{row.goal}</strong>
                        <span className={s.route}>
                          <Icon name="pin" size={15} />
                          <span>{row.fromPos}</span>
                          <Icon name="route" size={15} />
                          <Icon name="flag" size={15} />
                          <span>{row.toPos}</span>
                        </span>
                      </span>
                      <Icon name="right" size={17} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={s.save}
                    aria-label={
                      (ids.has(row.id) ? "Bỏ lưu " : "Lưu ") + row.goal
                    }
                    aria-pressed={ids.has(row.id)}
                    onClick={() => toggle(row.id)}
                  >
                    <Icon
                      name={ids.has(row.id) ? "bookmarked" : "bookmark"}
                      size={17}
                    />
                  </button>
                </article>
              );
            })}
            {!results.length && (
              <div className={s.empty}>
                <span>
                  {current && !hasFilters
                    ? "Chưa có lineup tại vị trí này."
                    : "Chưa có lineup phù hợp."}
                </span>
                {hasFilters ? (
                  <button
                    onClick={() => {
                      setAgent("");
                      setTeam("");
                      setSkill("");
                      scrollResults();
                    }}
                  >
                    Xóa bộ lọc
                  </button>
                ) : (
                  current && <button onClick={reset}>Xem tất cả lineup</button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
      {view && (
        <Preview
          data={view}
          files={{}}
          initial={0}
          close={() => show(undefined)}
          reading
        />
      )}
    </section>
  );
}
