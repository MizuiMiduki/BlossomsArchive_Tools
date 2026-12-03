import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import SnsAccountYearConnector from "../components/SnsAccountYearConnector";
import { playPageEntrance } from "../utils/animations";
import {
    extractBestShotsFromPosts,
    renderBestShotsCanvasPng,
    selectMonthlyBestShots,
    type BestShotItem,
    type BestShotLayoutMode,
    type BestShotSortMode,
} from "../utils/bestShotsCollage";
import { filterPostsByYear } from "../utils/snsAccountClient";
import { shareOrCopyPngBlob } from "../utils/snsShare";

export default function BestShotsCollage() {
    let pageRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    const currentYear = new Date().getFullYear();

    const [targetYear, setTargetYear] = createSignal(currentYear);
    const [layoutMode, setLayoutMode] = createSignal<BestShotLayoutMode>("calendar");
    const [sortMode, setSortMode] = createSignal<BestShotSortMode>("popular");
    const [customTitle, setCustomTitle] = createSignal("");
    const [shots, setShots] = createSignal<BestShotItem[]>([]);
    const [localMonth, setLocalMonth] = createSignal<number>(new Date().getMonth() + 1);
    const [isRendering, setIsRendering] = createSignal(false);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    const createdObjectUrls: string[] = [];

    onSettled(() => {
        if (pageRef) playPageEntrance(pageRef);
        return () => {
            for (const u of createdObjectUrls) {
                URL.revokeObjectURL(u);
            }
        };
    });

    const filteredShots = createMemo(() => {
        const list = [...filterPostsByYear(shots(), targetYear())];
        if (sortMode() === "popular") {
            list.sort((a, b) => b.score - a.score || b.createdAt.getTime() - a.createdAt.getTime());
        } else {
            list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list;
    });

    const monthlySlots = createMemo(() =>
        selectMonthlyBestShots(filteredShots(), targetYear()),
    );

    const effectiveTitle = createMemo(() => {
        if (customTitle().trim()) return customTitle().trim();
        return layoutMode() === "calendar"
            ? `${targetYear()} Best Shots Calendar`
            : `${targetYear()} Best Shots`;
    });

    const handleLocalImages = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const files = Array.from(input.files ?? []);
        if (files.length === 0) return;
        setErrorMsg("");

        const monthIdx = Math.max(0, Math.min(11, localMonth() - 1));
        const added: BestShotItem[] = files.map((file, i) => {
            const url = URL.createObjectURL(file);
            createdObjectUrls.push(url);
            const fallbackDate = new Date(targetYear(), monthIdx, Math.min(28, i + 1), 12, 0);
            const fileDate = file.lastModified ? new Date(file.lastModified) : fallbackDate;
            const resolvedDate =
                fileDate.getFullYear() === targetYear() ? fileDate : fallbackDate;

            return {
                id: `local-${Date.now()}-${i}`,
                src: url,
                createdAt: resolvedDate,
                score: 100 - i,
                caption: file.name,
            };
        });

        setShots((prev) => [...prev, ...added]);
        setStatusMsg(`${added.length}枚のローカル画像を ${targetYear()}年リストに追加しました。`);
        input.value = "";
    };

    const handleRemoveShot = (id: string) => {
        setShots((prev) => prev.filter((item) => item.id !== id));
    };

    const handleDownloadCollage = async () => {
        setIsRendering(true);
        setErrorMsg("");
        try {
            const blob = await renderBestShotsCanvasPng({
                items: filteredShots(),
                targetYear: targetYear(),
                layout: layoutMode(),
                titleText: effectiveTitle(),
            });
            const url = URL.createObjectURL(blob);
            if (!url.startsWith("blob:")) {
                URL.revokeObjectURL(url);
                throw new Error("安全なオブジェクトURLを生成できませんでした。");
            }
            const a = document.createElement("a");
            a.href = url;
            a.download = `best-shots-${targetYear()}-${layoutMode()}.png`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setStatusMsg(`${effectiveTitle()} のPNG画像を保存しました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像生成に失敗しました。");
        } finally {
            setIsRendering(false);
        }
    };

    const handleShareCollage = async () => {
        setIsRendering(true);
        setErrorMsg("");
        try {
            const blob = await renderBestShotsCanvasPng({
                items: filteredShots(),
                targetYear: targetYear(),
                layout: layoutMode(),
                titleText: effectiveTitle(),
            });
            const outcome = await shareOrCopyPngBlob(
                blob,
                `best-shots-${targetYear()}.png`,
                effectiveTitle(),
                `${effectiveTitle()} #BlossomsArchiveTools`,
            );
            if (outcome === "shared") setStatusMsg("共有シートから送信しました。");
            else if (outcome === "copied") setStatusMsg("画像をクリップボードにコピーしました。");
            else await handleDownloadCollage();
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "共有に失敗しました。");
        } finally {
            setIsRendering(false);
        }
    };

    return (
        <div ref={pageRef} class="ba-container ba-stack-6">
            <header class="ba-stack-2">
                <h1 class="ba-title-xl">ベストショット・画像投稿モザイクアート＆カレンダー</h1>
                <p class="ba-text-sm ba-text-muted">
                    連携アカウントの対象年の画像投稿やローカル選択写真から、年間カレンダー風レイアウトやモザイクアート画像をブラウザ内だけで生成・保存できます。
                </p>
            </header>

            <SnsAccountYearConnector
                targetYear={targetYear()}
                onYearChange={(y) => setTargetYear(y)}
                onFetched={(res) => {
                    const extracted = extractBestShotsFromPosts(res.posts, targetYear(), sortMode());
                    setShots(extracted);
                    setStatusMsg(`${res.session.handle} の${targetYear()}年画像投稿 ${extracted.length} 件を読み込みました。`);
                }}
                actionLabel={`${targetYear()}年の画像投稿を読み込む`}
            />

            <div class="ba-grid ba-grid--lg-12 ba-gap-6">
                {/* 左：ローカル追加・レイアウト設定 */}
                <section class="ba-lg-col-span-5 ba-stack-4" aria-label="レイアウト設定と画像追加">
                    <div class="ba-card ba-stack-3">
                        <h2 class="ba-title-md">レイアウト＆タイトル設定</h2>

                        <div class="ba-stack-1">
                            <label for="collage-title-input" class="ba-label">
                                画像タイトル（空欄時は対象年を自動反映）
                            </label>
                            <input
                                id="collage-title-input"
                                type="text"
                                class="ba-input"
                                placeholder={`${targetYear()} Best Shots`}
                                value={customTitle()}
                                onInput={(e) => setCustomTitle(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="collage-layout-select" class="ba-label">
                                    レイアウト
                                </label>
                                <select
                                    id="collage-layout-select"
                                    class="ba-select"
                                    value={layoutMode()}
                                    onChange={(e) => setLayoutMode(e.currentTarget.value as BestShotLayoutMode)}
                                >
                                    <option value="calendar">年間カレンダー (1〜12月)</option>
                                    <option value="mosaic-3x3">モザイク 3×3 (9枚)</option>
                                    <option value="mosaic-4x3">モザイク 4×3 (12枚)</option>
                                    <option value="mosaic-4x4">モザイク 4×4 (16枚)</option>
                                </select>
                            </div>
                            <div class="ba-stack-1">
                                <label for="collage-sort-select" class="ba-label">
                                    並び順
                                </label>
                                <select
                                    id="collage-sort-select"
                                    class="ba-select"
                                    value={sortMode()}
                                    onChange={(e) => setSortMode(e.currentTarget.value as BestShotSortMode)}
                                >
                                    <option value="popular">反応・人気順</option>
                                    <option value="latest">新しい順</option>
                                </select>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                disabled={isRendering()}
                                onClick={handleDownloadCollage}
                            >
                                {isRendering() ? "生成中..." : `${targetYear()}年画像をPNG保存`}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary"
                                disabled={isRendering()}
                                onClick={handleShareCollage}
                            >
                                共有 / コピー
                            </button>
                        </div>
                    </div>

                    <div class="ba-card ba-stack-3">
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">ローカル写真を追加</h2>
                            <button
                                type="button"
                                class="ba-btn ba-btn--ghost ba-btn--sm"
                                onClick={() => {
                                    setShots([]);
                                    setStatusMsg("画像リストをクリアしました。");
                                }}
                            >
                                クリア
                            </button>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                            <label for="local-shot-month" class="ba-label" style={{ margin: 0 }}>
                                割り当て月
                            </label>
                            <select
                                id="local-shot-month"
                                class="ba-select"
                                style={{ width: "auto" }}
                                value={String(localMonth())}
                                onChange={(e) => {
                                    const v = Number.parseInt(e.currentTarget.value, 10);
                                    if (Number.isFinite(v)) setLocalMonth(v);
                                }}
                            >
                                <For each={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]}>
                                    {(m) => <option value={String(m)}>{m}月</option>}
                                </For>
                            </select>

                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => fileInputRef?.click()}
                            >
                                画像を選択 (複数可)
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                class="ba-sr-only"
                                aria-label="ベストショット画像を選択"
                                onChange={handleLocalImages}
                            />
                        </div>
                    </div>

                    <Show when={errorMsg()}>
                        <div class="ba-alert ba-alert--danger" role="alert">
                            {errorMsg()}
                        </div>
                    </Show>
                    <Show when={statusMsg() && !errorMsg()}>
                        <div class="ba-alert ba-alert--success" role="status">
                            {statusMsg()}
                        </div>
                    </Show>
                </section>

                {/* 右：プレビューグリッド */}
                <section class="ba-lg-col-span-7 ba-stack-4" aria-label="ベストショットプレビュー">
                    <div class="ba-card ba-stack-4">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-lg ba-text-primary">{effectiveTitle()}</h2>
                            <span class="ba-badge ba-badge--neutral">
                                {targetYear()}年対象: {filteredShots().length} 枚
                            </span>
                        </div>

                        <Show when={layoutMode() === "calendar"}>
                            <div class="ba-grid ba-grid--cols-2 ba-grid--sm-3 ba-gap-3">
                                <For each={monthlySlots()}>
                                    {(slot, idx) => (
                                        <div
                                            class="ba-card ba-card--subtle ba-stack-1"
                                            style={{ padding: "0.5rem" }}
                                        >
                                            <div class="ba-flex ba-items-center ba-justify-between ba-text-xs ba-font-bold">
                                                <span>{idx() + 1}月</span>
                                                <Show when={slot}>
                                                    {(s) => (
                                                        <button
                                                            type="button"
                                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                                            onClick={() => handleRemoveShot(s().id)}
                                                            aria-label={`${idx() + 1}月の画像を除外`}
                                                        >
                                                            ×
                                                        </button>
                                                    )}
                                                </Show>
                                            </div>
                                            <Show
                                                when={slot}
                                                fallback={
                                                    <div
                                                        class="ba-flex ba-items-center ba-justify-center ba-text-xs ba-text-muted"
                                                        style={{
                                                            height: "96px",
                                                            "background-color": "var(--ba-surface-2)",
                                                            "border-radius": "8px",
                                                        }}
                                                    >
                                                        画像なし
                                                    </div>
                                                }
                                            >
                                                {(s) => (
                                                    <img
                                                        src={s().src}
                                                        alt={`${targetYear()}年${idx() + 1}月のベストショット`}
                                                        style={{
                                                            width: "100%",
                                                            height: "96px",
                                                            "object-fit": "cover",
                                                            "border-radius": "8px",
                                                        }}
                                                    />
                                                )}
                                            </Show>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <Show when={layoutMode() !== "calendar"}>
                            <Show
                                when={filteredShots().length > 0}
                                fallback={
                                    <p class="ba-text-sm ba-text-muted">
                                        連携アカウントから画像投稿を取得するか、ローカル写真を追加してください。
                                    </p>
                                }
                            >
                                <div class="ba-grid ba-grid--cols-3 ba-gap-2">
                                    <For each={filteredShots().slice(0, 16)}>
                                        {(item) => (
                                            <div style={{ position: "relative" }}>
                                                <img
                                                    src={item.src}
                                                    alt={item.caption || `${targetYear()}年の画像`}
                                                    style={{
                                                        width: "100%",
                                                        "aspect-ratio": "1 / 1",
                                                        "object-fit": "cover",
                                                        "border-radius": "8px",
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--secondary ba-btn--xs"
                                                    style={{ position: "absolute", top: "4px", right: "4px" }}
                                                    onClick={() => handleRemoveShot(item.id)}
                                                    aria-label="画像を除外"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        )}
                                    </For>
                                </div>
                            </Show>
                        </Show>
                    </div>
                </section>
            </div>

            <AdSense slot="2824614820" />
        </div>
    );
}
