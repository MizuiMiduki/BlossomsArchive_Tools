import {
    type AspectRatioId,
    type ColorPalette,
    COLOR_PALETTE_PRESETS,
    getAspectRatioOption,
    getContrastTextColor,
    rgba,
    fillRoundedRect,
    strokeRoundedRect,
    drawImageCover,
    drawWrappedText,
    drawWatermark,
} from "./snsCardCanvas";

export type ProfilePurposeId = "oshikatsu" | "camera" | "creator" | "gamer" | "business";

export type ProfileDesignId = "classic-card" | "editorial-poster" | "pop-badge";

export interface ProfileInfoItem {
    id: string;
    label: string;
    value: string;
}

export interface ProfileTemplateData {
    headerTitle: string;
    name: string;
    handle: string;
    badge: string;
    bio: string;
    items: ProfileInfoItem[];
    tags: string[];
}

export interface ProfilePurposeDefinition {
    id: ProfilePurposeId;
    name: string;
    description: string;
    defaultPaletteId: string;
    defaultData: ProfileTemplateData;
}

export interface ProfileDesignDefinition {
    id: ProfileDesignId;
    name: string;
    description: string;
}

export const PROFILE_DESIGNS: ProfileDesignDefinition[] = [
    {
        id: "classic-card",
        name: "クラシックカード",
        description: "写真とプロフィール項目を見やすく整理した定番2カラムデザイン",
    },
    {
        id: "editorial-poster",
        name: "マガジン・ポスター",
        description: "帯バナーと大見出しが映えるスタイリッシュな雑誌風レイアウト",
    },
    {
        id: "pop-badge",
        name: "ポップ・ステッカー",
        description: "ドット装飾とバッジ枠で親しみやすく仕上げるSNS映えデザイン",
    },
];

export const PROFILE_PURPOSES: ProfilePurposeDefinition[] = [
    {
        id: "oshikatsu",
        name: "推し活プロフィール",
        description: "最推し・参戦予定・好きな作品などを可愛くまとめる推し活向け",
        defaultPaletteId: "sakura",
        defaultData: {
            headerTitle: "OSHIKATSU PROFILE",
            name: "みずき",
            handle: "@mizuki_oshi",
            badge: "同担歓迎 / 無言フォローOK",
            bio: "好きな作品と推しの魅力をマイペースに語っています。ライブやイベント会場でぜひ仲良くしてください！",
            items: [
                { id: "oshi-1", label: "最推し", value: "〇〇くん（箱推し寄り）" },
                { id: "oshi-2", label: "推し歴", value: "3年目" },
                { id: "oshi-3", label: "好きな曲・回", value: "1stライブ / 桜色メロディ" },
                { id: "oshi-4", label: "参戦予定", value: "冬ツアー 東京公演 両日" },
                { id: "oshi-5", label: "地雷・配慮", value: "特になし（何でも話せます）" },
            ],
            tags: ["グッズ収集", "現地参戦", "イラスト", "遠征民"],
        },
    },
    {
        id: "camera",
        name: "カメラ機材紹介",
        description: "愛用のカメラボディ・レンズ・撮影ジャンルをスマートに紹介",
        defaultPaletteId: "ocean",
        defaultData: {
            headerTitle: "CAMERA GEAR & PROFILE",
            name: "Shota Photo",
            handle: "@shota_camera",
            badge: "Portrait / Street / Landscape",
            bio: "季節の光と空気感を大切に撮影しています。機材の相談や撮影のお誘いはDMからお気軽にどうぞ。",
            items: [
                { id: "cam-1", label: "メインボディ", value: "Full-Frame Mirrorless" },
                { id: "cam-2", label: "愛用レンズ", value: "35mm F1.4 / 85mm F1.8" },
                { id: "cam-3", label: "サブ・コンデジ", value: "Compact Digital 28mm" },
                { id: "cam-4", label: "現像ソフト", value: "Lightroom Classic" },
                { id: "cam-5", label: "活動エリア", value: "東京・横浜・関東近郊" },
            ],
            tags: ["スナップ", "ポートレート", "夜景", "オールドレンズ"],
        },
    },
    {
        id: "creator",
        name: "クリエイター・自己紹介",
        description: "制作ジャンル・使用ツール・依頼受付状況をまとめる名刺カード",
        defaultPaletteId: "lavender",
        defaultData: {
            headerTitle: "CREATOR PROFILE",
            name: "あおい",
            handle: "@aoi_design",
            badge: "ご依頼受付中 / Commission Open",
            bio: "イラスト・グラフィックデザイン・Web制作を中心に活動しています。作品の感想やご相談お待ちしています。",
            items: [
                { id: "cre-1", label: "専門ジャンル", value: "キャラクター / ロゴ / UI" },
                { id: "cre-2", label: "使用ツール", value: "CLIP STUDIO / Figma" },
                { id: "cre-3", label: "好きなテイスト", value: "透明感 / レトロポップ" },
                { id: "cre-4", label: "制作実績", value: "MVイラスト・同人誌装丁" },
                { id: "cre-5", label: "連絡先", value: "DMまたはメールにて" },
            ],
            tags: ["イラスト", "デザイン", "同人", "ポートフォリオ"],
        },
    },
    {
        id: "gamer",
        name: "ゲーマー・配信者",
        description: "プレイ中のタイトル・時間帯・VC環境を共有するフレンド募集カード",
        defaultPaletteId: "midnight",
        defaultData: {
            headerTitle: "GAMER PROFILE",
            name: "Ren_Gaming",
            handle: "@ren_fps_gg",
            badge: "PC / Console / VC OK",
            bio: "平日の夜と休日にランクや協力プレイを楽しんでいます！エンジョイ勢もガチ勢も気軽にフレンド申請どうぞ。",
            items: [
                { id: "gam-1", label: "メインゲーム", value: "FPS / アクションRPG" },
                { id: "gam-2", label: "プラットフォーム", value: "PC (Steam) / PS5" },
                { id: "gam-3", label: "よく遊ぶ時間", value: "21:00 〜 25:00" },
                { id: "gam-4", label: "プレイスタイル", value: "エンジョイ〜ランク目標" },
                { id: "gam-5", label: "VC環境", value: "Discord可（聞き専も歓迎）" },
            ],
            tags: ["FPS", "協力プレイ", "夜型", "エンジョイ勢"],
        },
    },
    {
        id: "business",
        name: "ビジネス・名刺",
        description: "肩書き・スキル・連絡先・QRコードをすっきりまとめるデジタル名刺向け",
        defaultPaletteId: "navy",
        defaultData: {
            headerTitle: "DIGITAL BUSINESS CARD",
            name: "山田 太郎",
            handle: "@taro_dev",
            badge: "Webエンジニア / フリーランス",
            bio: "フロントエンド設計とUI改善を中心に活動しています。ご相談はDMまたはメールからお気軽にどうぞ。",
            items: [
                { id: "biz-1", label: "専門領域", value: "TypeScript / Solid.js / Next.js" },
                { id: "biz-2", label: "拠点", value: "東京都（リモート対応可）" },
                { id: "biz-3", label: "Web / Portfolio", value: "https://example.com" },
                { id: "biz-4", label: "稼働時間", value: "平日 10:00 - 19:00" },
            ],
            tags: ["Web制作", "UI設計", "業務委託可", "登壇依頼歓迎"],
        },
    },
];

export interface ProfileRenderOptions {
    purpose: ProfilePurposeId;
    design: ProfileDesignId;
    aspectRatio: AspectRatioId;
    palette: ColorPalette;
    data: ProfileTemplateData;
    avatarImage: HTMLImageElement | HTMLCanvasElement | null;
    avatarZoom: number;
    avatarOffsetX: number;
    avatarOffsetY: number;
    qrImage?: HTMLImageElement | HTMLCanvasElement | null;
    showWatermark: boolean;
    scale?: number;
}

export function getProfilePurposeDefinition(id: ProfilePurposeId): ProfilePurposeDefinition {
    return PROFILE_PURPOSES.find((p) => p.id === id) || PROFILE_PURPOSES[0];
}

export function cloneProfileTemplateData(data: ProfileTemplateData): ProfileTemplateData {
    return {
        headerTitle: data.headerTitle,
        name: data.name,
        handle: data.handle,
        badge: data.badge,
        bio: data.bio,
        items: data.items.map((item) => ({ ...item })),
        tags: [...data.tags],
    };
}

export function getDefaultPaletteForPurpose(purposeId: ProfilePurposeId): ColorPalette {
    const def = getProfilePurposeDefinition(purposeId);
    return (
        COLOR_PALETTE_PRESETS.find((p) => p.id === def.defaultPaletteId) ||
        COLOR_PALETTE_PRESETS[0]
    );
}

function drawAvatarPlaceholder(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    palette: ColorPalette,
): void {
    fillRoundedRect(ctx, x, y, w, h, radius, rgba(palette.accent, 0.12));
    strokeRoundedRect(ctx, x, y, w, h, radius, rgba(palette.accent, 0.45), 3);

    const cx = x + w / 2;
    const cy = y + h / 2 - h * 0.06;
    const headR = Math.min(w, h) * 0.16;

    ctx.save();
    ctx.fillStyle = rgba(palette.accent, 0.45);
    ctx.beginPath();
    ctx.arc(cx, cy, headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy + headR * 2.1, headR * 1.55, Math.PI, 0);
    ctx.fill();

    ctx.font = '600 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PHOTO", cx, y + h - 28);
    ctx.restore();
}

function drawTagChips(
    ctx: CanvasRenderingContext2D,
    tags: string[],
    startX: number,
    startY: number,
    maxWidth: number,
    palette: ColorPalette,
): number {
    const cleanTags = tags.map((t) => t.trim()).filter(Boolean);
    if (cleanTags.length === 0) return startY;

    ctx.save();
    ctx.font = '600 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
    let x = startX;
    let y = startY;
    const chipH = 38;
    const gap = 10;

    for (const tag of cleanTags) {
        const label = tag.startsWith("#") ? tag : `#${tag}`;
        const textW = ctx.measureText(label).width;
        const chipW = textW + 26;
        if (x + chipW > startX + maxWidth && x > startX) {
            x = startX;
            y += chipH + gap;
        }
        fillRoundedRect(ctx, x, y, chipW, chipH, chipH / 2, rgba(palette.accent, 0.14));
        strokeRoundedRect(ctx, x, y, chipW, chipH, chipH / 2, rgba(palette.accent, 0.35), 1.5);
        ctx.fillStyle = palette.accent;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x + 13, y + chipH / 2 + 1);
        x += chipW + gap;
    }
    ctx.restore();
    return y + chipH;
}

function drawClassicCardDesign(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options: ProfileRenderOptions,
): void {
    const { palette, data, avatarImage, avatarZoom, avatarOffsetX, avatarOffsetY } = options;
    const isPortrait = height > width;
    const isSquare = width === height;

    // 背景と装飾グラデーション
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, rgba(palette.accent, 0.12));
    grad.addColorStop(0.5, rgba(palette.accent, 0.02));
    grad.addColorStop(1, rgba(palette.accent, 0.1));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const pad = isPortrait ? 52 : 56;
    const cardX = pad;
    const cardY = pad;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    // メインカード
    fillRoundedRect(ctx, cardX, cardY, cardW, cardH, 32, palette.surface);
    strokeRoundedRect(ctx, cardX, cardY, cardW, cardH, 32, rgba(palette.accent, 0.25), 3);

    // 上部アクセントライン
    fillRoundedRect(ctx, cardX + 36, cardY + 28, 88, 8, 4, palette.accent);

    ctx.save();
    ctx.font = '700 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(data.headerTitle || "PROFILE", cardX + 140, cardY + 32);
    ctx.restore();

    if (isPortrait) {
        // 4:5 縦長レイアウト
        const avatarSize = 230;
        const avatarX = cardX + (cardW - avatarSize) / 2;
        const avatarY = cardY + 74;

        if (avatarImage) {
            drawImageCover(ctx, avatarImage, avatarX, avatarY, avatarSize, avatarSize, {
                radius: avatarSize / 2,
                zoom: avatarZoom,
                offsetXPercent: avatarOffsetX,
                offsetYPercent: avatarOffsetY,
            });
            strokeRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, avatarSize / 2, palette.accent, 5);
        } else {
            drawAvatarPlaceholder(ctx, avatarX, avatarY, avatarSize, avatarSize, avatarSize / 2, palette);
        }

        let curY = avatarY + avatarSize + 24;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = '800 44px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(data.name || "Name", cardX + cardW / 2, curY, cardW - 80);
        curY += 54;

        if (data.handle) {
            ctx.font = '600 24px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.muted;
            ctx.fillText(data.handle, cardX + cardW / 2, curY, cardW - 80);
            curY += 36;
        }

        if (data.badge) {
            ctx.font = '700 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
            const badgeW = Math.min(cardW - 80, ctx.measureText(data.badge).width + 44);
            const badgeX = cardX + (cardW - badgeW) / 2;
            fillRoundedRect(ctx, badgeX, curY + 4, badgeW, 40, 20, palette.accent);
            ctx.fillStyle = getContrastTextColor(palette.accent);
            ctx.textBaseline = "middle";
            ctx.fillText(data.badge, cardX + cardW / 2, curY + 24, badgeW - 24);
            curY += 56;
        }

        if (data.bio) {
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.font = '500 23px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.text;
            const bioH = drawWrappedText(ctx, data.bio, cardX + 48, curY + 8, cardW - 96, 34, 3);
            curY += bioH + 24;
        }
        ctx.restore();

        // 項目リスト
        const listX = cardX + 44;
        const listW = cardW - 88;
        const maxItems = Math.min(data.items.length, 5);
        for (let i = 0; i < maxItems; i++) {
            const item = data.items[i];
            if (curY + 64 > cardY + cardH - 84) break;
            fillRoundedRect(ctx, listX, curY, listW, 56, 14, rgba(palette.accent, 0.07));
            ctx.save();
            ctx.textBaseline = "middle";
            ctx.font = '700 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.accent;
            ctx.textAlign = "left";
            ctx.fillText(item.label, listX + 20, curY + 28, 220);

            ctx.font = '600 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.text;
            ctx.fillText(item.value, listX + 250, curY + 28, listW - 270);
            ctx.restore();
            curY += 66;
        }

        if (curY + 42 < cardY + cardH - 20) {
            drawTagChips(ctx, data.tags, listX, curY + 6, listW, palette);
        }
        return;
    }

    // 16:9 / 1:1 2カラムレイアウト
    const leftW = isSquare ? 340 : 450;
    const leftX = cardX + 44;
    const rightX = leftX + leftW + 40;
    const rightW = cardX + cardW - 44 - rightX;

    // 左パネル背景
    fillRoundedRect(
        ctx,
        leftX,
        cardY + 72,
        leftW,
        cardH - 112,
        24,
        rgba(palette.accent, 0.06),
    );

    const avatarSize = isSquare ? 210 : 250;
    const avatarX = leftX + (leftW - avatarSize) / 2;
    const avatarY = cardY + 104;

    if (avatarImage) {
        drawImageCover(ctx, avatarImage, avatarX, avatarY, avatarSize, avatarSize, {
            radius: avatarSize / 2,
            zoom: avatarZoom,
            offsetXPercent: avatarOffsetX,
            offsetYPercent: avatarOffsetY,
        });
        strokeRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, avatarSize / 2, palette.accent, 5);
    } else {
        drawAvatarPlaceholder(ctx, avatarX, avatarY, avatarSize, avatarSize, avatarSize / 2, palette);
    }

    let leftY = avatarY + avatarSize + 28;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `800 ${isSquare ? 36 : 42}px "Noto Sans JP", "Hiragino Sans", sans-serif`;
    ctx.fillStyle = palette.text;
    ctx.fillText(data.name || "Name", leftX + leftW / 2, leftY, leftW - 32);
    leftY += isSquare ? 46 : 52;

    if (data.handle) {
        ctx.font = '600 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.fillText(data.handle, leftX + leftW / 2, leftY, leftW - 32);
        leftY += 38;
    }

    if (data.badge) {
        ctx.font = '700 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        const badgeW = Math.min(leftW - 36, ctx.measureText(data.badge).width + 38);
        const badgeX = leftX + (leftW - badgeW) / 2;
        fillRoundedRect(ctx, badgeX, leftY + 6, badgeW, 40, 20, palette.accent);
        ctx.fillStyle = getContrastTextColor(palette.accent);
        ctx.textBaseline = "middle";
        ctx.fillText(data.badge, leftX + leftW / 2, leftY + 26, badgeW - 20);
        leftY += 62;
    }

    if (data.bio) {
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '500 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        drawWrappedText(ctx, data.bio, leftX + 26, leftY + 8, leftW - 52, 32, isSquare ? 5 : 4);
    }
    ctx.restore();

    // 右カラム：情報アイテム
    let rightY = cardY + 76;
    const itemH = isSquare ? 96 : 86;
    const itemGap = 16;
    const maxItems = Math.min(data.items.length, 6);

    for (let i = 0; i < maxItems; i++) {
        const item = data.items[i];
        if (rightY + itemH > cardY + cardH - 110) break;
        fillRoundedRect(ctx, rightX, rightY, rightW, itemH, 16, palette.background);
        strokeRoundedRect(ctx, rightX, rightY, rightW, itemH, 16, rgba(palette.accent, 0.2), 2);

        // 左アクセントバー
        fillRoundedRect(ctx, rightX + 14, rightY + 18, 6, itemH - 36, 3, palette.accent);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '700 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.accent;
        ctx.fillText(item.label, rightX + 34, rightY + 15, rightW - 52);

        ctx.font = '600 25px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(item.value, rightX + 34, rightY + 45, rightW - 52);
        ctx.restore();

        rightY += itemH + itemGap;
    }

    drawTagChips(ctx, data.tags, rightX, rightY + 8, rightW, palette);
}

function drawEditorialPosterDesign(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options: ProfileRenderOptions,
): void {
    const { palette, data, avatarImage, avatarZoom, avatarOffsetX, avatarOffsetY } = options;
    const isPortrait = height > width;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    // 上部フルブリード帯バナー
    const bannerH = isPortrait ? 270 : 230;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, width, bannerH);

    // 幾何学アクセント
    ctx.save();
    ctx.fillStyle = rgba(getContrastTextColor(palette.accent), 0.1);
    ctx.beginPath();
    ctx.arc(width - 120, 70, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width - 280, 210, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const pad = 56;
    const bannerTextColor = getContrastTextColor(palette.accent);

    ctx.save();
    ctx.fillStyle = rgba(bannerTextColor, 0.85);
    ctx.font = '700 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(data.headerTitle || "PROFILE", pad, 40);

    const avatarSize = isPortrait ? 220 : 210;
    const avatarX = pad;
    const avatarY = bannerH - avatarSize / 2;

    // 名前・ハンドルをバナー内に配置
    const titleX = avatarX + avatarSize + 36;
    const titleMaxW = width - titleX - pad;
    ctx.fillStyle = bannerTextColor;
    ctx.font = '800 50px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.fillText(data.name || "Name", titleX, 88, titleMaxW);

    if (data.handle) {
        ctx.font = '600 25px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = rgba(bannerTextColor, 0.88);
        ctx.fillText(data.handle, titleX, 152, titleMaxW);
    }
    ctx.restore();

    // アバター（バナーに重なるスクワークル）
    if (avatarImage) {
        drawImageCover(ctx, avatarImage, avatarX, avatarY, avatarSize, avatarSize, {
            radius: 36,
            zoom: avatarZoom,
            offsetXPercent: avatarOffsetX,
            offsetYPercent: avatarOffsetY,
        });
        strokeRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 36, palette.background, 8);
    } else {
        fillRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 36, palette.surface);
        drawAvatarPlaceholder(ctx, avatarX, avatarY, avatarSize, avatarSize, 36, palette);
        strokeRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 36, palette.background, 8);
    }

    // バッジと自己紹介
    const infoTopY = bannerH + 24;
    const bioX = avatarX + avatarSize + 36;
    const bioW = width - bioX - pad;
    let curY = infoTopY;

    if (data.badge) {
        ctx.save();
        ctx.font = '700 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        const bw = Math.min(bioW, ctx.measureText(data.badge).width + 36);
        fillRoundedRect(ctx, bioX, curY, bw, 38, 10, rgba(palette.accent, 0.14));
        strokeRoundedRect(ctx, bioX, curY, bw, 38, 10, palette.accent, 2);
        ctx.fillStyle = palette.accent;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(data.badge, bioX + 18, curY + 19, bw - 24);
        ctx.restore();
        curY += 50;
    }

    if (data.bio) {
        ctx.save();
        ctx.font = '500 23px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        drawWrappedText(ctx, data.bio, bioX, curY, bioW, 34, 3);
        ctx.restore();
    }

    // 2列グリッドでプロフィール項目を表示
    const gridStartY = Math.max(avatarY + avatarSize + 34, bannerH + 170);
    const cols = isPortrait ? 1 : 2;
    const gapX = 24;
    const gapY = 20;
    const colW = (width - pad * 2 - gapX * (cols - 1)) / cols;
    const rowH = isPortrait ? 92 : 104;

    const maxItems = Math.min(data.items.length, 6);
    let lastGridY = gridStartY;

    for (let i = 0; i < maxItems; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const ix = pad + col * (colW + gapX);
        const iy = gridStartY + row * (rowH + gapY);
        if (iy + rowH > height - 90) break;

        const item = data.items[i];
        fillRoundedRect(ctx, ix, iy, colW, rowH, 18, palette.surface);
        strokeRoundedRect(ctx, ix, iy, colW, rowH, 18, rgba(palette.text, 0.12), 2);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '700 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.accent;
        ctx.fillText(item.label, ix + 24, iy + 18, colW - 48);

        ctx.font = '600 25px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(item.value, ix + 24, iy + 50, colW - 48);
        ctx.restore();

        lastGridY = iy + rowH;
    }

    if (lastGridY + 56 < height - 20) {
        drawTagChips(ctx, data.tags, pad, lastGridY + 22, width - pad * 2, palette);
    }
}

function drawPopBadgeDesign(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options: ProfileRenderOptions,
): void {
    const { palette, data, avatarImage, avatarZoom, avatarOffsetX, avatarOffsetY } = options;
    const isPortrait = height > width;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    // ドットパターン背景
    ctx.save();
    ctx.fillStyle = rgba(palette.accent, 0.15);
    const step = 42;
    for (let y = 24; y < height; y += step) {
        for (let x = 24; x < width; x += step) {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();

    const pad = 48;
    const cardX = pad;
    const cardY = pad + 18;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2 - 18;

    // ハードシャドウ
    fillRoundedRect(ctx, cardX + 12, cardY + 12, cardW, cardH, 30, rgba(palette.accent, 0.35));
    // 本体カード
    fillRoundedRect(ctx, cardX, cardY, cardW, cardH, 30, palette.surface);
    strokeRoundedRect(ctx, cardX, cardY, cardW, cardH, 30, palette.accent, 4);

    // ステッカー風ヘッダーピル
    ctx.save();
    ctx.font = '800 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
    const headerText = data.headerTitle || "PROFILE";
    const pillW = Math.min(cardW - 80, ctx.measureText(headerText).width + 56);
    const pillX = cardX + 40;
    const pillY = cardY - 22;
    fillRoundedRect(ctx, pillX, pillY, pillW, 44, 22, palette.accent);
    ctx.fillStyle = getContrastTextColor(palette.accent);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(headerText, pillX + pillW / 2, pillY + 22, pillW - 24);
    ctx.restore();

    // 上部プロフィールヘッダー領域
    const topY = cardY + 48;
    const avatarSize = isPortrait ? 190 : 185;
    const avatarX = cardX + 40;
    const avatarY = topY;

    // 写真枠ハードシャドウ
    fillRoundedRect(ctx, avatarX + 8, avatarY + 8, avatarSize, avatarSize, 28, rgba(palette.accent, 0.28));
    if (avatarImage) {
        drawImageCover(ctx, avatarImage, avatarX, avatarY, avatarSize, avatarSize, {
            radius: 28,
            zoom: avatarZoom,
            offsetXPercent: avatarOffsetX,
            offsetYPercent: avatarOffsetY,
        });
        strokeRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 28, palette.accent, 4);
    } else {
        fillRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 28, palette.background);
        drawAvatarPlaceholder(ctx, avatarX, avatarY, avatarSize, avatarSize, 28, palette);
    }

    const headX = avatarX + avatarSize + 34;
    const headW = cardX + cardW - 40 - headX;
    let headY = topY + 4;

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = '800 44px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.fillStyle = palette.text;
    ctx.fillText(data.name || "Name", headX, headY, headW);
    headY += 54;

    if (data.handle) {
        ctx.font = '600 23px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.fillText(data.handle, headX, headY, headW);
        headY += 34;
    }

    if (data.badge) {
        ctx.font = '700 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        const bw = Math.min(headW, ctx.measureText(data.badge).width + 34);
        fillRoundedRect(ctx, headX, headY + 4, bw, 36, 18, rgba(palette.accent, 0.16));
        ctx.fillStyle = palette.accent;
        ctx.textBaseline = "middle";
        ctx.fillText(data.badge, headX + 17, headY + 22, bw - 24);
        headY += 50;
    }

    if (data.bio) {
        ctx.textBaseline = "top";
        ctx.font = '500 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        drawWrappedText(ctx, data.bio, headX, headY + 4, headW, 32, 3);
    }
    ctx.restore();

    // 区切り破線
    const sepY = Math.max(avatarY + avatarSize + 26, topY + 220);
    ctx.save();
    ctx.strokeStyle = rgba(palette.accent, 0.35);
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(cardX + 40, sepY);
    ctx.lineTo(cardX + cardW - 40, sepY);
    ctx.stroke();
    ctx.restore();

    // 項目リスト
    const listYStart = sepY + 26;
    const cols = isPortrait ? 1 : 2;
    const gap = 18;
    const itemW = (cardW - 80 - gap * (cols - 1)) / cols;
    const itemH = isPortrait ? 86 : 94;
    const maxItems = Math.min(data.items.length, 6);
    let lastItemBottom = listYStart;

    for (let i = 0; i < maxItems; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const ix = cardX + 40 + col * (itemW + gap);
        const iy = listYStart + row * (itemH + gap);
        if (iy + itemH > cardY + cardH - 80) break;

        const item = data.items[i];
        fillRoundedRect(ctx, ix, iy, itemW, itemH, 16, rgba(palette.accent, 0.08));
        strokeRoundedRect(ctx, ix, iy, itemW, itemH, 16, rgba(palette.accent, 0.3), 2);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '700 19px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.accent;
        ctx.fillText(`★ ${item.label}`, ix + 20, iy + 15, itemW - 40);

        ctx.font = '700 24px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(item.value, ix + 20, iy + 45, itemW - 40);
        ctx.restore();

        lastItemBottom = iy + itemH;
    }

    if (lastItemBottom + 56 < cardY + cardH - 12) {
        drawTagChips(ctx, data.tags, cardX + 40, lastItemBottom + 18, cardW - 80, palette);
    }
}

export function renderProfileCardToCanvas(
    canvas: HTMLCanvasElement,
    options: ProfileRenderOptions,
): void {
    const dim = getAspectRatioOption(options.aspectRatio);
    const scale =
        typeof options.scale === "number" && Number.isFinite(options.scale) && options.scale > 0
            ? Math.min(2, Math.max(0.25, options.scale))
            : 1;
    const targetW = Math.round(dim.width * scale);
    const targetH = Math.round(dim.height * scale);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (scale !== 1) {
        ctx.scale(scale, scale);
    }

    if (options.design === "editorial-poster") {
        drawEditorialPosterDesign(ctx, dim.width, dim.height, options);
    } else if (options.design === "pop-badge") {
        drawPopBadgeDesign(ctx, dim.width, dim.height, options);
    } else {
        drawClassicCardDesign(ctx, dim.width, dim.height, options);
    }

    if (options.qrImage) {
        const qrSize = Math.round(Math.min(dim.width, dim.height) * 0.13);
        const qrPad = 8;
        const qrX = dim.width - qrSize - qrPad * 2 - 28;
        const qrY = dim.height - qrSize - qrPad * 2 - 42;
        fillRoundedRect(ctx, qrX, qrY, qrSize + qrPad * 2, qrSize + qrPad * 2, 10, "#ffffff");
        strokeRoundedRect(
            ctx,
            qrX,
            qrY,
            qrSize + qrPad * 2,
            qrSize + qrPad * 2,
            10,
            rgba(options.palette.accent, 0.35),
            2,
        );
        ctx.drawImage(options.qrImage, qrX + qrPad, qrY + qrPad, qrSize, qrSize);
    }

    drawWatermark(ctx, dim.width, dim.height, options.palette.muted, options.showWatermark);
    ctx.restore();
}
