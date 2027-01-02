import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    divideIntoTeams,
    parseMemberLines,
    shuffleWithCrypto,
} from "../utils/teamDivider";

export default function TeamDivider() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/team-divider", {
        defaultTitle: "チーム分け・順番シャッフルツール",
        defaultDescription:
            "メンバー名を入力してワンタップで均等なチーム分けやランダムな発表順を決定できる無料ツールです。暗号学的乱数で公平にシャッフルします。",
    });

    const [rawMembers, setRawMembers] = createSignal("佐藤\n鈴木\n高橋\n田中\n伊藤\n渡辺");
    const [teamCount, setTeamCount] = createSignal(2);
    const [mode, setMode] = createSignal<"teams" | "order">("teams");
    const [teamsResult, setTeamsResult] = createSignal<string[][]>([]);
    const [orderResult, setOrderResult] = createSignal<string[]>([]);
    const [copied, setCopied] = createSignal(false);

    const members = createMemo(() => parseMemberLines(rawMembers()));

    const runDivideOrShuffle = () => {
        const list = members();
        if (list.length === 0) {
            setTeamsResult([]);
            setOrderResult([]);
            return;
        }
        if (mode() === "teams") {
            setTeamsResult(divideIntoTeams(list, teamCount()));
        } else {
            setOrderResult(shuffleWithCrypto(list));
        }
        trackEvent("tool_execute", { tool: "team-divider", mode: mode() });
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        runDivideOrShuffle();
    });

    const formattedText = createMemo(() => {
        if (mode() === "teams") {
            return teamsResult()
                .map((team, idx) => `【チーム${idx + 1}】\n${team.join("、")}`)
                .join("\n\n");
        }
        return orderResult()
            .map((name, idx) => `${idx + 1}. ${name}`)
            .join("\n");
    });

    const handleCopy = async () => {
        const text = formattedText();
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "team-divider" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore
        }
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/team-divider/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/team-divider"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "ルーレット・抽選ツール", href: "/lottery/" },
                { label: "割り勘・傾斜配分 精算計算機", href: "/split-bill-calculator/" },
                { label: "日程調整テキスト生成", href: "/schedule-text/" },
            ]}
            preview={
                <section class="ba-card" aria-label="チーム分け・シャッフル結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">
                                {mode() === "teams" ? `${teamsResult().length}チーム分け結果` : "ランダム順番結果"}
                            </span>
                            <div class="ba-flex ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    onClick={runDivideOrShuffle}
                                >
                                    もう一度シャッフル
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--sm"
                                    disabled={!formattedText()}
                                    onClick={() => void handleCopy()}
                                >
                                    {copied() ? "コピーしました" : "結果をコピー"}
                                </button>
                                <SnsShareIconBar links={shareLinks()} />
                            </div>
                        </div>

                        {mode() === "teams" ? (
                            <div class="ba-grid-2 ba-gap-3" data-testid="teams-result">
                                <For each={teamsResult()}>
                                    {(team, idx) => (
                                        <div class="ba-panel ba-stack-2" style={{ padding: "0.85rem" }}>
                                            <div class="ba-text-xs ba-font-bold ba-text-primary">
                                                チーム {idx() + 1}（{team.length}名）
                                            </div>
                                            <ul class="ba-text-sm" style={{ margin: 0, "padding-left": "1.1rem" }}>
                                                <For each={team}>{(m) => <li>{m}</li>}</For>
                                            </ul>
                                        </div>
                                    )}
                                </For>
                            </div>
                        ) : (
                            <ol class="ba-panel ba-stack-1 ba-text-sm" style={{ padding: "1rem 1.25rem 1rem 2rem", margin: 0 }} data-testid="order-result">
                                <For each={orderResult()}>{(m) => <li>{m}</li>}</For>
                            </ol>
                        )}
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="メンバーと分け方の設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-grid-2 ba-gap-2">
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ${mode() === "teams" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => {
                                    setMode("teams");
                                    runDivideOrShuffle();
                                }}
                            >
                                チーム分け
                            </button>
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ${mode() === "order" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => {
                                    setMode("order");
                                    runDivideOrShuffle();
                                }}
                            >
                                順番シャッフル
                            </button>
                        </div>

                        {mode() === "teams" && (
                            <div class="ba-stack-2">
                                <span class="ba-label">チーム数: {teamCount()}チーム</span>
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={[2, 3, 4, 5, 6, 8]}>
                                        {(n) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${teamCount() === n ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => {
                                                    setTeamCount(n);
                                                    runDivideOrShuffle();
                                                }}
                                            >
                                                {n}チーム
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        )}

                        <div class="ba-field">
                            <label class="ba-label" for="team-members-input">
                                メンバー名（1行に1人・現在 {members().length}名）
                            </label>
                            <textarea
                                id="team-members-input"
                                class="ba-textarea"
                                style={{ height: "11rem" }}
                                value={rawMembers()}
                                onInput={(e) => setRawMembers(e.currentTarget.value)}
                                placeholder="1行につき1人ずつ入力..."
                            />
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--block"
                            onClick={runDivideOrShuffle}
                        >
                            {mode() === "teams" ? "チームを分ける" : "順番を決める"}
                        </button>
                    </div>
                </section>
            }
        />
    );
}
