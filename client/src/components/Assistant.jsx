import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles, Trash2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { request } from "../services/api";
import { invalidate } from "../services/queries";
import { useSession } from "../app/Session";
import { RecordEditor } from "../features/records/RecordEditor";

const prompts = [
  "Ringkasan bulan ini",
  "Pengeluaran terbesar",
  "Cek anggaran",
  "Target tabungan",
  "Tips hemat",
];
export function Assistant() {
  const { user } = useSession();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState(null);
  const [masked, setMasked] = useState(false);
  const dialog = useRef(null);
  const log = useRef(null);
  const active = useRef(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!open || draft) return;
    const panel = dialog.current;
    panel.showModal();
    panel.querySelector("input[type=text]").focus({ preventScroll: true });
    return () => panel.close();
  }, [open, draft]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, pending, open, draft, masked]);
  function append(item) {
    setMessages((old) => [...old.slice(-39), item]);
  }
  async function ask(value) {
    const message = value.trim();
    if (!message || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setText("");
    append({ mine: true, reply: message });
    try {
      const answer = await request(
        "chat",
        "POST",
        { message },
        true,
        controller.signal,
      );
      append(answer);
    } catch (err) {
      if (!controller.signal.aborted)
        append({ reply: err.message || "Koneksi terputus. Coba lagi." });
    } finally {
      active.current = null;
      setPending(false);
    }
  }
  function close() {
    setOpen(false);
  }
  if (draft)
    return (
      <RecordEditor
        path="transactions"
        row={{ ...draft, draftType: draft.type }}
        close={() => setDraft(null)}
        go={(path) => {
          setDraft(null);
          close();
          navigate("/" + path);
        }}
        done={() => {
          invalidate(client, "transactions", user);
          setDraft(null);
          setMessages((old) => [
            ...old.map((item) =>
              item.draft === draft ? { reply: "Draf sudah digunakan." } : item,
            ),
            { reply: "Transaksi berhasil disimpan." },
          ]);
        }}
      />
    );
  return (
    <>
      <button
        className="ai-launch"
        aria-label="Buka FinTrack AI"
        title="FinTrack AI"
        onClick={() => {
          setMasked(sessionStorage.getItem("hide-amounts") === "1");
          setOpen(true);
        }}
      >
        <Sparkles />
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="ai-panel"
          aria-label="FinTrack AI"
          onCancel={close}
          onClick={(e) => {
            if (e.target === dialog.current) close();
          }}
        >
          <div className="ai-inner" data-lenis-prevent="">
            <div className="ai-bar">
              <Sparkles />
              <h3>FinTrack AI</h3>
              <button
                aria-label="Hapus percakapan"
                disabled={pending || !messages.length}
                onClick={() => setMessages([])}
              >
                <Trash2 />
              </button>
              <button aria-label="Tutup asisten" onClick={close}>
                <X />
              </button>
            </div>
            {masked ? (
              <div className="ai-log">
                <p>
                  Saldo disembunyikan. Chat dapat menampilkan nominal keuangan.
                </p>
                <button className="link" onClick={() => setMasked(false)}>
                  Tampilkan di chat
                </button>
              </div>
            ) : (
              <div className="ai-log" role="log" ref={log}>
                {!messages.length && (
                  <>
                    <div className="ai-welcome">
                      <Sparkles />
                      <h3>Apa yang ingin kamu cek?</h3>
                      <p>
                        Tanyakan keuangan bulan ini atau bulan lalu. Untuk
                        menyiapkan transaksi, coba “Catat makan siang 15 ribu
                        dari Tunai”.
                      </p>
                    </div>
                    <div className="ai-prompts">
                      {prompts.map((p) => (
                        <button key={p} onClick={() => ask(p)}>
                          {p}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={m.mine ? "ai-bubble mine" : "ai-bubble"}
                  >
                    {m.reply}
                    {m.scenarios?.length > 0 && (
                      <table className="ai-scenarios" aria-label="Simulasi tabungan">
                        <thead>
                          <tr><th>Setoran per bulan</th><th>Waktu</th></tr>
                        </thead>
                        <tbody>
                          {m.scenarios.map(({ monthly, share, duration }) => (
                            <tr key={share || monthly}>
                              <td>{monthly}{share && " (" + share + ")"}</td>
                              <td>{duration}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {m.draft && (
                      <button
                        className="primary"
                        disabled={pending}
                        onClick={() => setDraft(m.draft)}
                      >
                        Tinjau transaksi
                      </button>
                    )}
                  </div>
                ))}
                {pending && <p role="status">Sedang memeriksa…</p>}
              </div>
            )}
            <div className="ai-compose">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(text);
                }}
              >
                <input
                  type="text"
                  aria-label="Pesan"
                  placeholder="Tulis pertanyaan…"
                  maxLength={500}
                  autoComplete="off"
                  value={text}
                  disabled={masked}
                  onChange={(e) => setText(e.target.value)}
                />
                <button
                  aria-label="Kirim pesan"
                  className="primary"
                  disabled={masked || !text.trim() || pending}
                >
                  <ArrowUp />
                </button>
              </form>
              <p>Pesan dikirim ke Google Gemini. Hindari data sensitif.</p>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
