"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HallArt, Icon, type HallItem } from "./HallArt";

const key = "haunted-hall.saved.v1";
const changed = "haunted-hall:saved";
let memory: string | null = null;
function read() {
  if (memory !== null) return memory;
  try {
    return localStorage.getItem(key) ?? "[]";
  } catch {
    return "[]";
  }
}
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changed, notify);
  };
}
function parse(text: string): string[] {
  try {
    const ids: unknown = JSON.parse(text);
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}
export function useSavedWorks() {
  const snapshot = useSyncExternalStore(subscribe, read, () => "[]");
  function setSaved(id: string, save: boolean) {
    const ids = new Set(parse(read()));
    if (save) ids.add(id);
    else ids.delete(id);
    const next = JSON.stringify([...ids]);
    try {
      localStorage.setItem(key, next);
      memory = null;
    } catch {
      // 保存領域を使えないブラウザーでも、このタブでは選択を引き継ぐ。
      memory = next;
    }
    window.dispatchEvent(new Event(changed));
  }
  return { saved: parse(snapshot), setSaved };
}

type Props = {
  items: HallItem[];
  saved: string[];
  onRemove: (id: string) => void;
  onOpen: (index: number) => void;
  onList: () => void;
  onClose: () => void;
};
export default function HallSaved({
  items,
  saved,
  onRemove,
  onOpen,
  onList,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const panel = dialog.current;
    panel?.showModal();
    return () => {
      if (timeout.current !== null) clearTimeout(timeout.current);
      panel?.close();
    };
  }, []);
  function close() {
    if (!dialog.current || timeout.current !== null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return onClose();
    dialog.current.dataset.closing = "true";
    timeout.current = setTimeout(onClose, 450);
  }
  return (
    <dialog
      className="hall-drawer"
      ref={dialog}
      aria-labelledby="hall-saved-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (
          event.target === dialog.current &&
          event.clientX < dialog.current.getBoundingClientRect().left
        )
          close();
      }}
    >
      <div className="hall-drawer-inner">
        <header>
          <h2 id="hall-saved-title" lang="en">
            Saved Works
          </h2>
          <IconButton
            label="保存リストを閉じる"
            variant="ghost"
            onClick={close}
            icon={<Icon name="close" />}
          />
        </header>
        <div className="hall-drawer-items">
          {!saved.length && (
            <div className="hall-drawer-empty">
              <Icon name="bookmark" />
              <p>保存した作品はありません。</p>
              <p>気になる作品を詳細画面から保存できます。</p>
              <button onClick={onList}>
                作品一覧を見る <Icon name="arrow" />
              </button>
            </div>
          )}
          {saved.map((id) => {
            const index = items.findIndex((item) => item.id === id);
            if (index < 0) return null;
            const item = items[index];
            return (
              <div className="hall-saved-row" key={id}>
                <button
                  className="hall-saved-work"
                  onClick={() => onOpen(index)}
                >
                  <HallArt item={item} index={index} sizes="80px" />
                  <span>
                    <b>{item.title}</b>
                    <small>{item.meta}</small>
                  </span>
                </button>
                <IconButton
                  label={`${item.title}の保存を解除`}
                  variant="ghost"
                  onClick={() => onRemove(id)}
                  icon={<Icon name="remove" />}
                />
              </div>
            );
          })}
        </div>
        <footer>
          <span>この端末に保存した作品</span>
          <b>{saved.length} 件</b>
        </footer>
      </div>
    </dialog>
  );
}
