"use client";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Dialog } from "../admin/Dialog";
import { routes } from "@/constants/routes";
import { useMapZoom } from "@/hooks/useMapZoom";
import { useMapDrag } from "@/hooks/useMapDrag";
import { useSaved } from "@/hooks/useSaved";
import { useProfile } from "@/hooks/useProfile";
import { useLineups } from "./LineupProvider";
import { useAgents } from "../agents/AgentProvider";
import AbilityIcon from "../agents/AbilityIcon";
import { useMaps } from "../maps/MapProvider";
import { mapUrl } from "@/lib/supabase/maps";
import NotFound from "@/app/not-found";
import Icon from "../ui/Icon";
import { SideBadge } from "./LineupCard";
import { GuidePhoto, Zoom } from "../admin/Guide";
import { stepTitles, chargeLabels, validVideo } from "@/utils/management";
import { findPoint } from "@/utils/maps";

import type { Entry, Point } from "@/types/management";
import s from "./LineupDetail.module.css";

type Mark = { name: string; point?: Point };
function Minimap({
  src,
  marks,
  controls,
}: {
  src: string;
  marks: Mark[];
  controls?: ReturnType<typeof useMapZoom<HTMLSpanElement>>;
}) {
  const zoom = controls?.zoom ?? 1;
  const { handlers } = useMapDrag(zoom > 1);

  return (
    <>
      <span
        className={s.radar}
        ref={controls?.viewport}
        data-zoom={zoom > 1}
        {...(controls && handlers)}
      >
        <span ref={controls?.plane} style={{ "--zoom": zoom } as CSSProperties}>
          <Image src={src} alt="Minimap" fill unoptimized draggable={false} />
          {marks.map(
            ({ point, name }, i) =>
              point && (
                <b
                  key={i}
                  title={name}
                  data-end={i === 1}
                  style={{ left: point.x + "%", top: point.y + "%" }}
                >
                  {i + 1}
                </b>
              ),
          )}
        </span>
      </span>
      <span className={s.positions}>
        {marks.map(({ name }, i) => (
          <span key={i}>
            <b>{i + 1}</b>
            <span>
              <small>{i ? "Điểm đến" : "Điểm đứng"}</small>
              <strong>{name}</strong>
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

function ExpandedMap({
  src,
  marks,
  name,
  site,
}: {
  src: string;
  marks: Mark[];
  name: string;
  site: string;
}) {
  const controls = useMapZoom<HTMLSpanElement>();
  const enlarged = controls.zoom > 1;
  function toggleZoom() {
    if (enlarged) return controls.scale(1);
    const points = marks.flatMap(({ point }) => (point ? [point] : []));
    const center = (axis: "x" | "y") =>
      points.length
        ? points.reduce((v, p) => v + p[axis], 0) / (100 * points.length)
        : 0.5;
    controls.scale(2, { x: center("x"), y: center("y") });
  }
  return (
    <div className={s.largeMap}>
      <header>
        <h2 className={s.mapTitle}>
          <Icon name="maps" />
          {name}
          <small>{site === "Mid" ? "Mid" : site + " Site"}</small>
        </h2>
        <button
          type="button"
          onClick={toggleZoom}
          aria-pressed={enlarged}
          aria-label={enlarged ? "Thu nhỏ bản đồ" : "Phóng to 2 lần"}
          title={enlarged ? "Thu nhỏ" : "Phóng to 2 lần"}
        >
          {enlarged ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
        </button>
      </header>
      <Minimap src={src} marks={marks} controls={controls} />
    </div>
  );
}
export default function LineupDetail() {
  const { slug } = useParams<{ slug: string }>();
  const {
    published,
    managed: own,
    problem,
    loading,
    managing,
    reload,
  } = useLineups();
  const { canCreate, ready } = useProfile();
  const fromAdmin = useSearchParams().get("from") === "admin";
  const managed = fromAdmin && canCreate && own.some((x) => x.slug === slug);
  if (loading || (fromAdmin && (!ready || managing)))
    return (
      <p className={s.state} role="status">
        Đang tải lineup…
      </p>
    );
  if (problem)
    return (
      <div className={s.state} role="alert">
        {problem}
        <button onClick={reload}>Thử lại</button>
      </div>
    );
  const row = (managed ? own : published).find((x) => x.slug === slug);
  return row ? (
    <Guide key={row.id} row={row} managed={managed} />
  ) : (
    <NotFound />
  );
}
function Guide({ row: r, managed }: { row: Entry; managed: boolean }) {
  const [index, step] = useState(0),
    [zoom, setZoom] = useState(false),
    [mapOpen, setMapOpen] = useState(false);
  const { managed: owned } = useLineups();
  const { ids, toggle, ready } = useSaved();
  const { avatar, bySlug } = useAgents(),
    a = bySlug.get(r.agentSlug);
  const catalog = useMaps();
  const map = (managed ? catalog.maps : catalog.visible).find(
    (m) => m.slug === r.mapSlug,
  );
  const params = useSearchParams();
  const fromMap = params.get("map") === r.mapSlug;
  const fromAgent = params.get("agent") === r.agentSlug;
  const saved = ids.has(r.id);
  const back = managed
    ? routes.admin
    : fromMap
      ? routes.map(r.mapSlug)
      : fromAgent
        ? routes.agent(r.agentSlug)
        : params.has("saved")
          ? routes.saved
          : routes.home;
  const backTitle = managed
    ? "Về quản lý lineup"
    : fromMap
      ? "Về bản đồ"
      : fromAgent
        ? "Về đặc vụ"
        : params.has("saved")
          ? "Về mục Đã lưu"
          : "Về thư viện";
  const current = r.steps[index];
  const pins = (["from", "to"] as const).map((k, i) => {
    const id = i ? r.to_position_id : r.from_position_id;
    const name = i ? r.toPos : r.fromPos;
    const p = id
      ? map?.positions.find((x) => x.id === id)
      : findPoint(map?.positions ?? [], name);
    return { point: r.pins[k] ?? p, name: p?.name ?? name };
  });
  return (
    <section className={s.page}>
      <div className={s.top}>
        <Link className={s.back} href={back} aria-label={backTitle}>
          <Icon name="back" />
        </Link>
        <h1 title={r.goal}>{r.goal}</h1>
        <SideBadge side={r.side} />
        <div className={s.actions}>
          <button
            type="button"
            disabled={!ready}
            aria-pressed={saved}
            aria-label={saved ? "Bỏ lưu lineup" : "Lưu lineup"}
            onClick={() => toggle(r.id)}
          >
            <Icon name={saved ? "bookmarked" : "bookmark"} size={18} />
            <span>{saved ? "Đã lưu" : "Lưu"}</span>
          </button>
          {owned.some((item) => item.id === r.id) && (
            <Link href={routes.editLineup(r.id)} aria-label="Chỉnh sửa lineup">
              <Icon name="edit" size={17} />
              <span>Chỉnh sửa</span>
            </Link>
          )}
        </div>
      </div>
      <div className={s.body}>
        <div className={s.steps}>
          <button
            className={s.hero}
            disabled={!current.image}
            aria-label="Phóng to ảnh hướng dẫn"
            onClick={() => setZoom(true)}
          >
            <GuidePhoto step={current} aim={index === 1} />
            <span className={s.count}>Bước {index + 1} / 3</span>
            {current.image && (
              <span className={s.expand}>
                <Icon name="expand" size={17} />
              </span>
            )}
          </button>
          <div className={s.thumbs} role="group" aria-label="Các bước">
            {stepTitles.map((t, i) => (
              <button
                key={t}
                aria-pressed={i === index}
                aria-label={t}
                onClick={() => step(i)}
              >
                {r.steps[i].image && <GuidePhoto step={r.steps[i]} cover />}
                <span>
                  <b>{i + 1}</b>
                  {t}
                </span>
              </button>
            ))}
          </div>
          <div className={s.instructions} aria-live="polite">
            <h2>
              <span>0{index + 1}</span>
              {stepTitles[index]}
            </h2>
            <p>{current.text || "Chưa có mô tả cho bước này."}</p>
            <div className={s.nav}>
              {index ? (
                <button onClick={() => step(index - 1)}>
                  <Icon name="back" size={16} />
                  Bước trước
                </button>
              ) : (
                <Link href={back}>
                  <Icon name="back" size={16} />
                  {backTitle}
                </Link>
              )}
              {index < 2 ? (
                <button className={s.primary} onClick={() => step(index + 1)}>
                  Bước tiếp theo <Icon name="route" />
                </button>
              ) : (
                <button className={s.primary} onClick={() => step(0)}>
                  <Icon name="reset" size={16} />
                  Xem lại
                </button>
              )}
            </div>
          </div>
        </div>
        <aside className={s.side} aria-label="Thông tin lineup">
          <section
            className={s.agent}
            style={{ "--accent": a?.color ?? "#445073" } as CSSProperties}
          >
            <Link
              className={s.profile}
              href={
                managed && !a?.is_active
                  ? routes.editAgent(r.agentSlug)
                  : routes.agent(r.agentSlug)
              }
            >
              <Image
                src={avatar(r.agentSlug)}
                alt=""
                width={52}
                height={52}
                unoptimized
              />
              <div>
                <h2>{r.agent}</h2>
                <span>{a?.role}</span>
              </div>
              <Icon name="right" size={16} />
            </Link>
            <div className={s.ability}>
              <span>
                <AbilityIcon
                  slug={r.agentSlug}
                  skill={r.skill}
                  code={r.key}
                  size={25}
                />
              </span>
              <div>
                <small>Kỹ năng</small>
                <strong>{r.skill}</strong>
              </div>
              <kbd>{r.key}</kbd>
            </div>
            <dl className={s.stats}>
              {r.action && (
                <div>
                  <dt>
                    <Icon name="mouse" size={15} />
                    Thao tác
                  </dt>
                  <dd>{r.action}</dd>
                </div>
              )}
              {r.steps[1]?.mouseButton && (
                <>
                  <dt>
                    <Icon name="mouse" size={15} />
                    Nút chuột
                  </dt>
                  <dd>
                    {r.steps[1].mouseButton === "right"
                      ? "Chuột phải"
                      : "Chuột trái"}
                  </dd>
                </>
              )}
              {r.charge !== null && (
                <div>
                  <dt>
                    <Icon name="charge" size={15} />
                    Lực bắn
                  </dt>
                  <dd>
                    {chargeLabels[r.charge]}
                    <span aria-hidden className={s.meter}>
                      {[1, 2, 3].map((n) => (
                        <i key={n} data-filled={n <= (r.charge ?? 0)} />
                      ))}
                    </span>
                  </dd>
                </div>
              )}
              {r.bounces !== null && (
                <div>
                  <dt>
                    <Icon name="bounce" size={15} />
                    Số lần nảy
                  </dt>
                  <dd>{r.bounces ? r.bounces + " lần" : "Không nảy"}</dd>
                </div>
              )}
            </dl>
            {r.video && validVideo(r.video) && (
              <a
                className={s.video}
                target="_blank"
                rel="noreferrer"
                href={r.video}
              >
                <Icon name="link" size={16} />
                Xem video hướng dẫn
              </a>
            )}
          </section>
          {map && (
            <button
              type="button"
              className={s.map}
              onClick={() => setMapOpen(true)}
              aria-haspopup="dialog"
              aria-label={"Phóng to bản đồ " + map.name}
            >
              <span className={s.mapTitle}>
                <Icon name="maps" size={19} />
                {map.name}
                <small>{r.site === "Mid" ? "Mid" : r.site + " Site"}</small>
                <Icon name="expand" size={17} />
              </span>
              <Minimap src={mapUrl(map.minimap)} marks={pins} />
            </button>
          )}
        </aside>
      </div>
      {mapOpen && map && (
        <Dialog
          title={"Bản đồ " + map.name}
          close={() => setMapOpen(false)}
          width={780}
        >
          <ExpandedMap
            src={mapUrl(map.minimap)}
            marks={pins}
            name={map.name}
            site={r.site}
          />
        </Dialog>
      )}
      {zoom && (
        <Zoom step={current} aim={index === 1} close={() => setZoom(false)} />
      )}
    </section>
  );
}
