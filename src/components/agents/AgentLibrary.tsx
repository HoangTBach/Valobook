"use client";
import { useState } from "react";
import Link from "next/link";
import { routes } from "@/constants/routes";
import { normalize } from "@/utils/search";
import { roles, type Agent } from "@/types/agent";
import { useLineups } from "../lineups/LineupProvider";
import { useAgents } from "./AgentProvider";
import { AgentArt, Pager, AgentStatus } from "./AgentParts";
import type { View } from "@/types/lineup";
import { SearchBox } from "../maps/MapLibrary";
import Icon from "../ui/Icon";
import { FilterMenu } from "../lineups/FilterDropdown";
import shared from "../admin/CatalogTable.module.css";
import CatalogTable, {
  CatalogStatus,
  CatalogActions,
} from "../admin/CatalogTable";
import aCss from "../admin/Admin.module.css";
import { Dialog } from "../admin/Dialog";
import { deleteAgent, agentError } from "@/lib/supabase/agents";
import AbilityIcon from "./AbilityIcon";
import ViewToggle from "../ui/ViewToggle";

import s from "./Agents.module.css";

export default function AgentLibrary({ admin = false }: { admin?: boolean }) {
  const roster = useAgents(),
    library = useLineups();
  const [query, search] = useState(""),
    [role, filter] = useState(""),
    [status, setStatus] = useState("");
  const [sort, order] = useState(admin ? "Tên A–Z" : ""),
    [view, switchView] = useState<View>(admin ? "list" : "grid"),
    [page, go] = useState(1);
  const [target, ask] = useState<Agent | null>(null);
  if (roster.problem || roster.loading || library.problem || library.loading)
    return <AgentStatus />;
  const agents = admin ? roster.agents : roster.visible;
  const rows = admin ? library.entries : library.published;
  const totals = new Map<string, number>();
  for (const r of rows)
    totals.set(r.agentSlug, 1 + (totals.get(r.agentSlug) ?? 0));
  const count = (a: Agent) => totals.get(a.slug) ?? 0;
  const term = normalize(query).replaceAll(" ", "");
  const list = agents
    .filter(
      (a) =>
        (!role || role === a.role) &&
        (!status || a.is_active === (status === "Hiển thị")) &&
        normalize(
          [a.name, a.country, ...a.skills.map((k) => k.skill)].join(" "),
        )
          .replaceAll(" ", "")
          .includes(term),
    )
    .sort((a, b) => {
      if (sort === "Tên A–Z") return a.name.localeCompare(b.name, "vi");
      if (sort === "Số lượng lineup ↓")
        return count(b) - count(a) || a.name.localeCompare(b.name, "vi");
      if (sort === "Số lượng lineup ↑")
        return count(a) - count(b) || a.name.localeCompare(b.name, "vi");
      if (sort === "Vừa chỉnh sửa")
        return b.updated_at.localeCompare(a.updated_at);
      return a.sort_order - b.sort_order;
    });
  const size = 8,
    current = Math.min(page, Math.ceil(list.length / size) || 1);
  const choices = ["Tên A–Z", "Số lượng lineup ↓", "Số lượng lineup ↑"];
  function changeSort(next: string) {
    order(next);
    go(1);
  }
  const sortMenu = (
    <FilterMenu
      field="sort"
      choices={admin ? [...choices, "Vừa chỉnh sửa"] : choices}
      value={sort}
      onChange={changeSort}
    />
  );
  const selected = role || status || query;
  return (
    <section
      className={admin ? s.page : s.page + " " + shared.library}
      data-admin={admin}
    >
      <header className={s.head}>
        <h1>{admin ? "Quản lý đặc vụ" : "Đặc vụ"}</h1>
        <span>
          {list.length} đặc vụ · {list.filter((a) => count(a) > 0).length} có
          lineup
        </span>
        {admin && (
          <Link
            className={aCss.primary}
            href={routes.addAgent}
            aria-label="Thêm đặc vụ"
          >
            <Icon name="plus" size={18} />
            <span>Thêm đặc vụ</span>
          </Link>
        )}
      </header>
      <div className={admin ? s.filters : s.filters + " " + shared.toolbar}>
        {admin && (
          <SearchBox
            label="Tìm đặc vụ"
            value={query}
            onChange={(v) => {
              go(1);
              search(v);
            }}
          />
        )}
        {admin ? (
          <>
            <FilterMenu
              field="role"
              choices={roles}
              value={role}
              onChange={(r) => {
                go(1);
                filter(r);
              }}
            />
            <FilterMenu
              field="status"
              choices={["Hiển thị", "Đã ẩn"]}
              value={status}
              onChange={(v) => {
                go(1);
                setStatus(v);
              }}
            />
          </>
        ) : (
          <div className={s.pills} aria-label="Vai trò" role="group">
            {["", ...roles].map((r) => (
              <button
                key={r}
                aria-pressed={r === role}
                onClick={() => {
                  go(1);
                  filter(r);
                }}
              >
                {r || "Tất cả"}
              </button>
            ))}
          </div>
        )}
        {sortMenu}
        <ViewToggle value={view} onChange={switchView} />
      </div>
      {view === "list" ? (
        list.length ? (
          <CatalogTable
            key={[current, role, status, query, sort].join("|")}
            title={admin ? "Quản lý đặc vụ" : "Đặc vụ"}
            kind="agents"
            headings={["Đặc vụ", "Vai trò", "Kỹ năng", "Lineup"]}
            rows={list.slice((current - 1) * size, current * size).map((a) => ({
              name: a.name,
              image: roster.avatar(a.slug),
              href: a.is_active
                ? routes.agent(a.slug)
                : routes.editAgent(a.slug),
              cells: [
                a.role,
                <>
                  {a.skills.map((sk) => (
                    <span title={sk.key + " · " + sk.skill} key={sk.key}>
                      <AbilityIcon
                        slug={a.slug}
                        code={sk.key}
                        skill={sk.skill}
                        size={20}
                      />
                    </span>
                  ))}
                </>,
                count(a) + " lineup",
              ],
              controls: admin
                ? {
                    edit: routes.editAgent(a.slug),
                    remove: () => ask(a),
                    status: <CatalogStatus active={a.is_active} />,
                  }
                : undefined,
            }))}
          />
        ) : null
      ) : (
        <div
          className={s.grid}
          key={[view, current, role, status, query, sort].join("|")}
        >
          {list.slice((current - 1) * size, current * size).map((a) => {
            const content = (
              <>
                <AgentArt a={a} />
                <span className={s.caption}>
                  <span>
                    <strong>{a.name}</strong>
                    <small>{a.role}</small>
                  </span>
                  <span data-link={!!count(a) && a.is_active}>
                    {!a.is_active && <small>Đã ẩn</small>}
                    {count(a)} lineup
                    {a.is_active && <Icon name="right" size={13} />}
                  </span>
                </span>
              </>
            );
            return (
              <article className={s.card} key={a.slug}>
                {!a.is_active ? (
                  <div className={s.open}>{content}</div>
                ) : (
                  <Link
                    className={s.open}
                    href={routes.agent(a.slug)}
                    prefetch={false}
                  >
                    {content}
                  </Link>
                )}
                {admin && (
                  <CatalogActions
                    name={a.name}
                    edit={routes.editAgent(a.slug)}
                    overlay
                    remove={() => ask(a)}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
      {!list.length && (
        <div className={s.state}>
          {selected ? "Không tìm thấy đặc vụ phù hợp." : "Chưa có đặc vụ."}
          {selected && (
            <button
              onClick={() => {
                search("");
                filter("");
                setStatus("");
                go(1);
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}
      <Pager
        page={current}
        size={size}
        total={list.length}
        label="đặc vụ"
        go={(n) => {
          go(n);
          window.scrollTo({ top: 0 });
        }}
      />
      {target && (
        <ConfirmDelete
          agent={target}
          count={count(target)}
          close={() => ask(null)}
        />
      )}
    </section>
  );
}

function ConfirmDelete({
  agent,
  count,
  close,
}: {
  agent: Agent;
  count: number;
  close: () => void;
}) {
  const { sync } = useAgents(),
    { notify } = useLineups();
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function remove() {
    if (count || busy) return;
    wait(true);
    try {
      await deleteAgent(agent);
      sync(agent, true);
      notify("Đã xóa " + agent.name + ".");
      close();
    } catch (e) {
      fail(agentError(e));
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog title="Xóa đặc vụ" close={close} busy={busy} width={490}>
      <>
        <div className={aCss.emblem}>
          <Icon name="trash" />
        </div>
        <h2 className={aCss.deleteTitle}>Xóa {agent.name}?</h2>
        <p className={aCss.deleteText}>
          {count
            ? "Còn " +
              count +
              " lineup đang dùng đặc vụ này. Hãy ẩn đặc vụ để giữ lại dữ liệu."
            : "Thao tác này sẽ xóa đặc vụ và bộ kỹ năng. Bạn không thể hoàn tác."}
        </p>
        {error && (
          <p role="alert" className={aCss.error}>
            {error}
          </p>
        )}
        <div className={aCss.end}>
          <button className={aCss.secondary} onClick={close} disabled={busy}>
            Hủy
          </button>
          {count ? (
            <Link
              className={aCss.primary}
              href={routes.editAgent(agent.slug)}
              onClick={close}
            >
              Chỉnh sửa
            </Link>
          ) : (
            <button disabled={busy} className={aCss.primary} onClick={remove}>
              {busy ? "Đang xóa…" : "Xóa đặc vụ"}
            </button>
          )}
        </div>
      </>
    </Dialog>
  );
}
