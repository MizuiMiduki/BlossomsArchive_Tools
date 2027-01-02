import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import {
    clearSnsAuthSession,
    completeMisskeyMiAuthCallback,
    connectBlueskyWithAppPassword,
    connectMastodonWithToken,
    fetchSnsPostsForYear,
    getAvailableTargetYears,
    loadSnsAuthSession,
    prepareMisskeyMiAuthUrl,
    type AuthSnsPlatform,
    type SnsAccountFetchResult,
    type SnsAuthSession,
} from "../utils/snsAccountClient";

interface SnsAccountYearConnectorProps {
    targetYear: number;
    onYearChange: (year: number) => void;
    onFetched: (result: SnsAccountFetchResult) => void;
    actionLabel?: string;
}

export default function SnsAccountYearConnector(props: SnsAccountYearConnectorProps) {
    const [platform, setPlatform] = createSignal<AuthSnsPlatform>("misskey");
    const [authMode, setAuthMode] = createSignal<"public" | "auth">("public");
    const [publicInput, setPublicInput] = createSignal("");
    const [serverHost, setServerHost] = createSignal("misskey.io");
    const [authSecret, setAuthSecret] = createSignal("");
    const [blueskyId, setBlueskyId] = createSignal("");
    const [persistLocal, setPersistLocal] = createSignal(false);
    const [session, setSession] = createSignal<SnsAuthSession | null>(loadSnsAuthSession("misskey"));
    const [isBusy, setIsBusy] = createSignal(false);
    const [errorMsg, setErrorMsg] = createSignal("");
    const [infoMsg, setInfoMsg] = createSignal("");

    const availableYears = createMemo(() =>
        getAvailableTargetYears(session()?.accountCreatedAt ?? null),
    );

    const syncStoredSession = (plat: AuthSnsPlatform) => {
        setPlatform(plat);
        setSession(loadSnsAuthSession(plat));
        setServerHost(plat === "mastodon" ? "mastodon.social" : plat === "misskey" ? "misskey.io" : "bsky.social");
        setErrorMsg("");
    };

    onSettled(() => {
        if (typeof window === "undefined") return;
        const search = window.location.search;
        if (!search.includes("session=")) return;
        void completeMisskeyMiAuthCallback(search)
            .then((completed) => {
                if (completed) {
                    setPlatform("misskey");
                    setSession(completed);
                    setInfoMsg(`Misskey (${completed.handle}) と連携しました。`);
                    try {
                        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
                        window.history.replaceState(null, "", cleanUrl);
                    } catch {
                        // ignore
                    }
                }
            })
            .catch((err) => {
                setErrorMsg(err instanceof Error ? err.message : "MiAuthコールバックの処理に失敗しました。");
            });
    });

    const handleStartMiAuth = () => {
        setErrorMsg("");
        try {
            const callbackUrl = `${window.location.origin}${window.location.pathname}`;
            const authUrl = prepareMisskeyMiAuthUrl(serverHost(), callbackUrl, persistLocal());
            window.location.assign(authUrl);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "MiAuth URLの生成に失敗しました。");
        }
    };

    const handleConnectAuth = async (e: Event) => {
        e.preventDefault();
        setIsBusy(true);
        setErrorMsg("");
        setInfoMsg("");
        try {
            const plat = platform();
            let connected: SnsAuthSession;
            if (plat === "bluesky") {
                connected = await connectBlueskyWithAppPassword(blueskyId(), authSecret(), persistLocal());
            } else if (plat === "mastodon") {
                connected = await connectMastodonWithToken(serverHost(), authSecret(), persistLocal());
            } else {
                handleStartMiAuth();
                return;
            }
            setSession(connected);
            setAuthSecret("");
            setInfoMsg(`${connected.handle} と連携しました（開設年: ${connected.accountCreatedAt ? new Date(connected.accountCreatedAt).getFullYear() : "不明"}）。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "アカウント連携に失敗しました。");
        } finally {
            setIsBusy(false);
        }
    };

    const handleDisconnect = () => {
        clearSnsAuthSession(platform());
        setSession(null);
        setInfoMsg("アカウント連携を解除し、保存済みトークンを削除しました。");
    };

    const handleFetchYearData = async () => {
        setIsBusy(true);
        setErrorMsg("");
        setInfoMsg("サーバーへの負荷を抑えるため、間隔を空けてゆっくり取得しています…");
        try {
            const result = await fetchSnsPostsForYear({
                platform: platform(),
                targetYear: props.targetYear,
                session: session(),
                publicHandleOrUrl: publicInput(),
                onProgress: ({ page, maxPages, fetchedCount }) => {
                    setInfoMsg(`サーバー負荷を抑えながら取得中…（${page}/${maxPages}ページ・現在${fetchedCount}件）`);
                },
            });
            setSession(result.session);
            props.onFetched(result);
            setInfoMsg(
                `${result.session.handle} の ${props.targetYear}年データ（${result.posts.length}件）を取得しました。`,
            );
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "投稿データの取得に失敗しました。");
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <div class="ba-card ba-stack-4">
            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                <h2 class="ba-title-md">アカウント連携 ＆ 対象年設定</h2>
                <div class="ba-flex ba-items-center ba-gap-2">
                    <label for="sns-target-year-select" class="ba-label" style={{ margin: 0 }}>
                        対象年
                    </label>
                    <select
                        id="sns-target-year-select"
                        class="ba-select"
                        style={{ width: "auto" }}
                        value={String(props.targetYear)}
                        onChange={(e) => {
                            const val = Number.parseInt(e.currentTarget.value, 10);
                            if (Number.isFinite(val)) props.onYearChange(val);
                        }}
                    >
                        <For each={availableYears()}>
                            {(yr) => (
                                <option value={String(yr)}>
                                    {yr}年
                                </option>
                            )}
                        </For>
                    </select>
                </div>
            </div>

            {/* SNS選択タブ */}
            <div class="ba-flex ba-flex-wrap ba-gap-2" role="group" aria-label="連携SNSを選択">
                {(["misskey", "mastodon", "bluesky"] as AuthSnsPlatform[]).map((plat) => (
                    <button
                        type="button"
                        class={`ba-btn ba-btn--sm ${platform() === plat ? "ba-btn--primary" : "ba-btn--secondary"}`}
                        aria-pressed={platform() === plat ? "true" : "false"}
                        onClick={() => syncStoredSession(plat)}
                    >
                        {plat === "misskey" ? "Misskey" : plat === "mastodon" ? "Mastodon" : "Bluesky"}
                    </button>
                ))}
            </div>

            {/* 連携済みアカウント情報 */}
            <Show when={session()}>
                {(s) => (
                    <div class="ba-card ba-card--subtle ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2" style={{ padding: "0.75rem" }}>
                        <div class="ba-stack-1">
                            <span class="ba-text-sm ba-font-bold">
                                {s().displayName} ({s().handle})
                            </span>
                            <span class="ba-text-xs ba-text-muted">
                                {s().accountCreatedAt
                                    ? `開設年: ${new Date(s().accountCreatedAt!).getFullYear()}年`
                                    : "開設年: 自動取得対象"}
                                {s().token ? " ・ 認証トークン連携済み" : " ・ 公開アカウント参照"}
                            </span>
                        </div>
                        <button
                            type="button"
                            class="ba-btn ba-btn--ghost ba-btn--xs"
                            onClick={handleDisconnect}
                        >
                            連携解除
                        </button>
                    </div>
                )}
            </Show>

            {/* 公開ハンドル取得 vs 認証連携切替 */}
            <div class="ba-flex ba-flex-wrap ba-gap-2">
                <button
                    type="button"
                    class={`ba-btn ba-btn--xs ${authMode() === "public" ? "ba-btn--primary" : "ba-btn--outline"}`}
                    onClick={() => setAuthMode("public")}
                >
                    ハンドル / URLで取得
                </button>
                <button
                    type="button"
                    class={`ba-btn ba-btn--xs ${authMode() === "auth" ? "ba-btn--primary" : "ba-btn--outline"}`}
                    onClick={() => setAuthMode("auth")}
                >
                    トークン / MiAuth連携
                </button>
            </div>

            <Show when={authMode() === "public"}>
                <div class="ba-flex ba-flex-wrap ba-gap-2">
                    <label for="sns-public-handle-input" class="ba-sr-only">
                        アカウントハンドルまたはURL
                    </label>
                    <input
                        id="sns-public-handle-input"
                        type="text"
                        class="ba-input"
                        style={{ "flex-grow": 1, "min-width": "14rem" }}
                        placeholder={
                            platform() === "misskey"
                                ? "@user@misskey.io"
                                : platform() === "mastodon"
                                  ? "@user@mastodon.social"
                                  : "user.bsky.social"
                        }
                        value={publicInput()}
                        onInput={(e) => setPublicInput(e.currentTarget.value)}
                    />
                    <button
                        type="button"
                        class="ba-btn ba-btn--primary"
                        disabled={isBusy()}
                        onClick={handleFetchYearData}
                    >
                        {isBusy() ? "取得中..." : (props.actionLabel ?? `${props.targetYear}年のデータを取得`)}
                    </button>
                </div>
            </Show>

            <Show when={authMode() === "auth"}>
                <form
                    onSubmit={handleConnectAuth}
                    class="ba-stack-3"
                    {...({
                        toolname: "sns-account-auth-connect",
                        tooldescription: "Misskey MiAuth・Mastodonトークン・Blueskyアプリパスワードでアカウント連携します",
                    } as Record<string, string>)}
                >
                    <Show when={platform() === "misskey"}>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <label for="misskey-auth-host" class="ba-sr-only">
                                Misskeyサーバーホスト
                            </label>
                            <input
                                id="misskey-auth-host"
                                type="text"
                                class="ba-input"
                                style={{ "flex-grow": 1 }}
                                placeholder="misskey.io"
                                value={serverHost()}
                                onInput={(e) => setServerHost(e.currentTarget.value)}
                            />
                            <button type="submit" class="ba-btn ba-btn--primary" disabled={isBusy()}>
                                MiAuthで認証して連携
                            </button>
                        </div>
                    </Show>

                    <Show when={platform() === "mastodon"}>
                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-2">
                            <input
                                type="text"
                                class="ba-input"
                                aria-label="Mastodonサーバーホスト"
                                placeholder="mastodon.social"
                                value={serverHost()}
                                onInput={(e) => setServerHost(e.currentTarget.value)}
                            />
                            <input
                                type="password"
                                class="ba-input"
                                aria-label="Mastodonアクセストークン"
                                placeholder="アクセストークン"
                                value={authSecret()}
                                onInput={(e) => setAuthSecret(e.currentTarget.value)}
                            />
                        </div>
                        <button type="submit" class="ba-btn ba-btn--primary" disabled={isBusy()}>
                            Mastodonトークンで連携
                        </button>
                    </Show>

                    <Show when={platform() === "bluesky"}>
                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-2">
                            <input
                                type="text"
                                class="ba-input"
                                aria-label="Blueskyハンドル"
                                placeholder="user.bsky.social"
                                value={blueskyId()}
                                onInput={(e) => setBlueskyId(e.currentTarget.value)}
                            />
                            <input
                                type="password"
                                class="ba-input"
                                aria-label="Blueskyアプリパスワード"
                                placeholder="アプリパスワード (xxxx-xxxx-xxxx-xxxx)"
                                value={authSecret()}
                                onInput={(e) => setAuthSecret(e.currentTarget.value)}
                            />
                        </div>
                        <button type="submit" class="ba-btn ba-btn--primary" disabled={isBusy()}>
                            Blueskyアプリパスワードで連携
                        </button>
                    </Show>

                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs ba-text-muted">
                        <input
                            type="checkbox"
                            checked={persistLocal()}
                            onChange={(e) => setPersistLocal(e.currentTarget.checked)}
                        />
                        <span>ブラウザに連携セッションを記憶する（OFF時はタブ終了で消去）</span>
                    </label>
                </form>

                <Show when={session()}>
                    <button
                        type="button"
                        class="ba-btn ba-btn--primary ba-btn--block"
                        disabled={isBusy()}
                        onClick={handleFetchYearData}
                    >
                        {isBusy() ? "取得中..." : (props.actionLabel ?? `${props.targetYear}年のデータを取得`)}
                    </button>
                </Show>
            </Show>

            <Show when={errorMsg()}>
                <div class="ba-alert ba-alert--danger" role="alert">
                    {errorMsg()}
                </div>
            </Show>
            <Show when={infoMsg() && !errorMsg()}>
                <div class="ba-alert ba-alert--success" role="status">
                    {infoMsg()}
                </div>
            </Show>
        </div>
    );
}
