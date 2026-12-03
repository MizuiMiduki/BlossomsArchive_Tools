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

export type AnnouncementPurposeId =
    | "event-menu"
    | "stream-event"
    | "release"
    | "notice";

export type AnnouncementDesignId =
    | "flyer-split"
    | "banner-showcase"
    | "pop-grid";

export interface AnnouncementItem {
    id: string;
    name: string;
    price: string;
    note: string;
}

export interface AnnouncementTemplateData {
    badge: string;
    title: string;
    subtitle: string;
    dateTime: string;
    location: string;
    items: AnnouncementItem[];
    footer: string;
}

export interface AnnouncementPurposeDefinition {
    id: AnnouncementPurposeId;
    name: string;
    description: string;
    defaultPaletteId: string;
    defaultData: AnnouncementTemplateData;
}

export interface AnnouncementDesignDefinition {
    id: AnnouncementDesignId;
    name: string;
    description: string;
}

export const ANNOUNCEMENT_DESIGNS: AnnouncementDesignDefinition[] = [
    {
        id: "flyer-split",
        name: "フライヤー分割",
        description: "メイン画像と告知タイトル・お品書きを左右/上下に整理した見やすい構成",
    },
    {
        id: "banner-showcase",
        name: "バナー・ショーケース",
        description: "上部の強調ヘッダーと一覧テーブルで詳細情報をしっかり伝えるデザイン",
    },
    {
        id: "pop-grid",
        name: "ポップ・フレーム",
        description: "斜めストライプ装飾とカード型アイテム枠でタイムラインで目を引く告知画像",
    },
];

export const ANNOUNCEMENT_PURPOSES: AnnouncementPurposeDefinition[] = [
    {
        id: "event-menu",
        name: "イベントお品書き",
        description: "同人イベント・即売会・マルシェ用の頒布物・価格リスト",
        defaultPaletteId: "sunset",
        defaultData: {
            badge: "お品書き",
            title: "冬コミ・展示即売会 お品書き",
            subtitle: "新刊・新作グッズを多数ご用意してお待ちしております！",
            dateTime: "2026.12.20 (Sun) 11:00 - 16:00",
            location: "東1ホール スペース A-01",
            items: [
                { id: "menu-1", name: "新刊イラスト集「Sample」", price: "¥1,000", note: "B5 / フルカラー36P" },
                { id: "menu-2", name: "アクリルスタンド（全2種）", price: "¥1,200", note: "高さ約12cm / 台座付き" },
                { id: "menu-3", name: "ステッカー＆ポストカードセット", price: "¥500", note: "会場限定セット" },
                { id: "menu-4", name: "既刊まとめ本", price: "¥800", note: "少部数再販" },
            ],
            footer: "お取り置き不可・釣り銭のないようご協力ください / @your_handle",
        },
    },
    {
        id: "stream-event",
        name: "配信・イベント告知",
        description: "YouTube配信・ライブ・オフ会・コラボ企画のスケジュール告知",
        defaultPaletteId: "midnight",
        defaultData: {
            badge: "LIVE ANNOUNCEMENT",
            title: "特別コラボ配信＆雑談ナイト",
            subtitle: "新作お披露目と視聴者参加型の特別企画を開催します！",
            dateTime: "2026.12.12 (Sat) 21:00 START",
            location: "YouTube Live / Twitch",
            items: [
                { id: "str-1", name: "オープニングトーク", price: "21:00〜", note: "近況報告＆最新のお知らせ" },
                { id: "str-2", name: "メインコラボ企画", price: "21:30〜", note: "ゲストと一緒に協力チャレンジ" },
                { id: "str-3", name: "質問＆マシュマロ返信", price: "22:30〜", note: "コメント欄からも随時受付" },
            ],
            footer: "待機所URLはリプライから！感想は #ハッシュタグ へ",
        },
    },
    {
        id: "release",
        name: "新作・リリース告知",
        description: "新曲・同人誌・アプリ・グッズ通販などの発売・公開アナウンス",
        defaultPaletteId: "lavender",
        defaultData: {
            badge: "NEW RELEASE",
            title: "1st Digital Album「Title」発売",
            subtitle: "全8曲入り・各種音楽配信サービス＆通販ショップにて公開開始！",
            dateTime: "2026.12.15 ON SALE",
            location: "BOOTH / 各種配信ストア",
            items: [
                { id: "rel-1", name: "通常版デジタル配信", price: "¥1,500", note: "ハイレゾ音源・歌詞カードPDF付" },
                { id: "rel-2", name: "限定盤CD＋ブックレット", price: "¥2,800", note: "描き下ろしジャケット仕様" },
                { id: "rel-3", name: "早期購入特典", price: "無料付属", note: "限定スマホ壁紙ダウンロードコード" },
            ],
            footer: "試聴クロスフェード公開中！詳細はプロフィールのリンクへ",
        },
    },
    {
        id: "notice",
        name: "募集・お知らせ",
        description: "イラスト有償依頼受付・参加者募集・大切なお知らせテンプレート",
        defaultPaletteId: "mint",
        defaultData: {
            badge: "INFORMATION",
            title: "12月分のご依頼・制作受付のお知らせ",
            subtitle: "個人様・企業様問わず、まずはDMまたはフォームからご相談ください。",
            dateTime: "受付期間：12月1日 〜 12月20日",
            location: "X DM / 専用受付フォーム",
            items: [
                { id: "not-1", name: "SNSアイコン・立ち絵制作", price: "¥8,000〜", note: "納期目安：2〜3週間" },
                { id: "not-2", name: "1枚絵・キービジュアル", price: "¥18,000〜", note: "商用利用・差分追加相談可" },
                { id: "not-3", name: "ロゴ・サムネイルデザイン", price: "¥5,000〜", note: "修正2回まで無料対応" },
            ],
            footer: "最新の空き枠・利用規約はWebサイトをご確認ください @your_handle",
        },
    },
];

export interface AnnouncementRenderOptions {
    purpose: AnnouncementPurposeId;
    design: AnnouncementDesignId;
    aspectRatio: AspectRatioId;
    palette: ColorPalette;
    data: AnnouncementTemplateData;
    coverImage: HTMLImageElement | HTMLCanvasElement | null;
    imageZoom: number;
    imageOffsetX: number;
    imageOffsetY: number;
    showWatermark: boolean;
    scale?: number;
}

export function getAnnouncementPurposeDefinition(
    id: AnnouncementPurposeId,
): AnnouncementPurposeDefinition {
    return (
        ANNOUNCEMENT_PURPOSES.find((p) => p.id === id) || ANNOUNCEMENT_PURPOSES[0]
    );
}

export function cloneAnnouncementTemplateData(
    data: AnnouncementTemplateData,
): AnnouncementTemplateData {
    return {
        badge: data.badge,
        title: data.title,
        subtitle: data.subtitle,
        dateTime: data.dateTime,
        location: data.location,
        items: data.items.map((item) => ({ ...item })),
        footer: data.footer,
    };
}

export function getDefaultPaletteForAnnouncementPurpose(
    purposeId: AnnouncementPurposeId,
): ColorPalette {
    const def = getAnnouncementPurposeDefinition(purposeId);
    return (
        COLOR_PALETTE_PRESETS.find((p) => p.id === def.defaultPaletteId) ||
        COLOR_PALETTE_PRESETS[0]
    );
}

function drawCoverPlaceholder(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    palette: ColorPalette,
): void {
    fillRoundedRect(ctx, x, y, w, h, radius, rgba(palette.accent, 0.1));
    strokeRoundedRect(ctx, x, y, w, h, radius, rgba(palette.accent, 0.4), 3);

    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.save();
    ctx.strokeStyle = rgba(palette.accent, 0.45);
    ctx.lineWidth = 4;
    strokeRoundedRect(ctx, cx - 44, cy - 38, 88, 66, 12, rgba(palette.accent, 0.45), 4);
    ctx.beginPath();
    ctx.arc(cx - 18, cy - 16, 8, 0, Math.PI * 2);
    ctx.fillStyle = rgba(palette.accent, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 20);
    ctx.lineTo(cx - 8, cy - 2);
    ctx.lineTo(cx + 10, cy + 12);
    ctx.lineTo(cx + 24, cy + 2);
    ctx.lineTo(cx + 36, cy + 20);
    ctx.stroke();

    ctx.font = '700 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("KEY VISUAL", cx, cy + 40);
    ctx.restore();
}

function drawMetaPill(
    ctx: CanvasRenderingContext2D,
    label: string,
    x: number,
    y: number,
    maxW: number,
    palette: ColorPalette,
): number {
    if (!label.trim()) return 0;
    ctx.save();
    ctx.font = '700 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
    const w = Math.min(maxW, ctx.measureText(label).width + 32);
    fillRoundedRect(ctx, x, y, w, 40, 12, rgba(palette.accent, 0.13));
    strokeRoundedRect(ctx, x, y, w, 40, 12, rgba(palette.accent, 0.3), 1.5);
    ctx.fillStyle = palette.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + 16, y + 20, w - 32);
    ctx.restore();
    return w;
}

function drawFlyerSplitDesign(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options: AnnouncementRenderOptions,
): void {
    const { palette, data, coverImage, imageZoom, imageOffsetX, imageOffsetY } = options;
    const isPortrait = height > width;
    const isSquare = width === height;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    // 装飾サークル
    ctx.save();
    ctx.fillStyle = rgba(palette.accent, 0.09);
    ctx.beginPath();
    ctx.arc(width - 90, 90, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const pad = 48;
    const cardX = pad;
    const cardY = pad;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    fillRoundedRect(ctx, cardX, cardY, cardW, cardH, 30, palette.surface);
    strokeRoundedRect(ctx, cardX, cardY, cardW, cardH, 30, rgba(palette.accent, 0.25), 3);

    if (isPortrait) {
        // 4:5 上下分割
        const imgX = cardX + 36;
        const imgY = cardY + 36;
        const imgW = cardW - 72;
        const imgH = 350;

        if (coverImage) {
            drawImageCover(ctx, coverImage, imgX, imgY, imgW, imgH, {
                radius: 22,
                zoom: imageZoom,
                offsetXPercent: imageOffsetX,
                offsetYPercent: imageOffsetY,
            });
        } else {
            drawCoverPlaceholder(ctx, imgX, imgY, imgW, imgH, 22, palette);
        }

        let curY = imgY + imgH + 28;
        if (data.badge) {
            ctx.save();
            ctx.font = '800 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
            const bw = Math.min(imgW, ctx.measureText(data.badge).width + 40);
            fillRoundedRect(ctx, imgX, curY, bw, 42, 21, palette.accent);
            ctx.fillStyle = getContrastTextColor(palette.accent);
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(data.badge, imgX + 20, curY + 21, bw - 32);
            ctx.restore();
            curY += 56;
        }

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '800 42px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        const titleH = drawWrappedText(ctx, data.title || "告知タイトル", imgX, curY, imgW, 52, 2);
        curY += titleH + 10;

        if (data.subtitle) {
            ctx.font = '500 23px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.muted;
            const subH = drawWrappedText(ctx, data.subtitle, imgX, curY, imgW, 33, 2);
            curY += subH + 16;
        }
        ctx.restore();

        // 日時・場所ピル
        let pillX = imgX;
        const w1 = drawMetaPill(ctx, data.dateTime, pillX, curY, imgW, palette);
        if (w1 > 0) pillX += w1 + 12;
        if (pillX + 160 < imgX + imgW) {
            drawMetaPill(ctx, data.location, pillX, curY, imgX + imgW - pillX, palette);
            curY += 54;
        } else {
            if (w1 > 0) curY += 50;
            const w2 = drawMetaPill(ctx, data.location, imgX, curY, imgW, palette);
            if (w2 > 0) curY += 50;
        }

        // アイテムリスト
        const itemH = 74;
        const gap = 12;
        for (const item of data.items.slice(0, 5)) {
            if (curY + itemH > cardY + cardH - 76) break;
            fillRoundedRect(ctx, imgX, curY, imgW, itemH, 16, palette.background);
            strokeRoundedRect(ctx, imgX, curY, imgW, itemH, 16, rgba(palette.accent, 0.2), 1.5);

            ctx.save();
            ctx.textBaseline = "top";
            ctx.textAlign = "left";
            ctx.font = '700 24px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.text;
            ctx.fillText(item.name, imgX + 20, curY + 12, imgW - 220);

            if (item.note) {
                ctx.font = '500 19px "Noto Sans JP", "Hiragino Sans", sans-serif';
                ctx.fillStyle = palette.muted;
                ctx.fillText(item.note, imgX + 20, curY + 44, imgW - 220);
            }

            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.font = '800 28px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.accent;
            ctx.fillText(item.price, imgX + imgW - 20, curY + itemH / 2, 180);
            ctx.restore();

            curY += itemH + gap;
        }

        if (data.footer) {
            ctx.save();
            ctx.font = '600 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.muted;
            ctx.textAlign = "left";
            ctx.textBaseline = "bottom";
            ctx.fillText(data.footer, imgX, cardY + cardH - 22, imgW);
            ctx.restore();
        }
        return;
    }

    // 16:9 / 1:1 左右分割
    const leftW = isSquare ? 360 : 520;
    const leftX = cardX + 36;
    const leftY = cardY + 36;
    const leftH = cardH - 72;

    if (coverImage) {
        drawImageCover(ctx, coverImage, leftX, leftY, leftW, leftH, {
            radius: 22,
            zoom: imageZoom,
            offsetXPercent: imageOffsetX,
            offsetYPercent: imageOffsetY,
        });
        strokeRoundedRect(ctx, leftX, leftY, leftW, leftH, 22, rgba(palette.accent, 0.25), 2);
    } else {
        drawCoverPlaceholder(ctx, leftX, leftY, leftW, leftH, 22, palette);
    }

    const rightX = leftX + leftW + 36;
    const rightW = cardX + cardW - 36 - rightX;
    let curY = cardY + 38;

    if (data.badge) {
        ctx.save();
        ctx.font = '800 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
        const bw = Math.min(rightW, ctx.measureText(data.badge).width + 38);
        fillRoundedRect(ctx, rightX, curY, bw, 40, 20, palette.accent);
        ctx.fillStyle = getContrastTextColor(palette.accent);
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(data.badge, rightX + 19, curY + 20, bw - 30);
        ctx.restore();
        curY += 54;
    }

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `800 ${isSquare ? 36 : 44}px "Noto Sans JP", "Hiragino Sans", sans-serif`;
    ctx.fillStyle = palette.text;
    const titleH = drawWrappedText(ctx, data.title || "告知タイトル", rightX, curY, rightW, isSquare ? 46 : 54, 2);
    curY += titleH + 10;

    if (data.subtitle) {
        ctx.font = '500 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        const subH = drawWrappedText(ctx, data.subtitle, rightX, curY, rightW, 32, 2);
        curY += subH + 16;
    }
    ctx.restore();

    // メタピル
    let pillX = rightX;
    const w1 = drawMetaPill(ctx, data.dateTime, pillX, curY, rightW, palette);
    if (w1 > 0) pillX += w1 + 12;
    if (data.location && pillX + 150 < rightX + rightW) {
        drawMetaPill(ctx, data.location, pillX, curY, rightX + rightW - pillX, palette);
        curY += 54;
    } else {
        if (w1 > 0) curY += 48;
        const w2 = drawMetaPill(ctx, data.location, rightX, curY, rightW, palette);
        if (w2 > 0) curY += 50;
    }

    // アイテム一覧
    const itemH = isSquare ? 78 : 76;
    const gap = 12;
    for (const item of data.items.slice(0, 5)) {
        if (curY + itemH > cardY + cardH - 64) break;
        fillRoundedRect(ctx, rightX, curY, rightW, itemH, 16, palette.background);
        strokeRoundedRect(ctx, rightX, curY, rightW, itemH, 16, rgba(palette.accent, 0.2), 1.5);
        fillRoundedRect(ctx, rightX + 12, curY + 14, 6, itemH - 28, 3, palette.accent);

        ctx.save();
        ctx.textBaseline = "top";
        ctx.textAlign = "left";
        ctx.font = '700 23px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(item.name, rightX + 28, curY + 12, rightW - 210);

        if (item.note) {
            ctx.font = '500 18px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.muted;
            ctx.fillText(item.note, rightX + 28, curY + 44, rightW - 210);
        }

        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = '800 26px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.accent;
        ctx.fillText(item.price, rightX + rightW - 18, curY + itemH / 2, 165);
        ctx.restore();

        curY += itemH + gap;
    }

    if (data.footer) {
        ctx.save();
        ctx.font = '600 19px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(data.footer, rightX, cardY + cardH - 20, rightW);
        ctx.restore();
    }
}

function drawBannerShowcaseDesign(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options: AnnouncementRenderOptions,
): void {
    const { palette, data, coverImage, imageZoom, imageOffsetX, imageOffsetY } = options;
    const isPortrait = height > width;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    // 上部アクセントバナー
    const bannerH = isPortrait ? 270 : 225;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, width, bannerH);

    const pad = 52;
    const bannerText = getContrastTextColor(palette.accent);

    ctx.save();
    let headY = 34;
    if (data.badge) {
        ctx.font = '800 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        const bw = Math.min(width - pad * 2, ctx.measureText(data.badge).width + 34);
        fillRoundedRect(ctx, pad, headY, bw, 36, 8, rgba(bannerText, 0.2));
        ctx.fillStyle = bannerText;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(data.badge, pad + 17, headY + 18, bw - 24);
        headY += 48;
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = bannerText;
    ctx.font = `800 ${isPortrait ? 46 : 48}px "Noto Sans JP", "Hiragino Sans", sans-serif`;
    const tH = drawWrappedText(ctx, data.title || "告知タイトル", pad, headY, width - pad * 2, 56, 2);
    headY += tH + 6;

    if (data.subtitle) {
        ctx.font = '500 22px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = rgba(bannerText, 0.9);
        ctx.fillText(data.subtitle, pad, headY, width - pad * 2);
    }
    ctx.restore();

    // コンテンツ領域
    const bodyY = bannerH + 28;
    const bodyH = height - bodyY - 58;

    // 日時・場所バー
    let barY = bodyY;
    let px = pad;
    const w1 = drawMetaPill(ctx, data.dateTime, px, barY, width - pad * 2, palette);
    if (w1 > 0) px += w1 + 14;
    if (data.location && px + 180 < width - pad) {
        drawMetaPill(ctx, data.location, px, barY, width - pad - px, palette);
        barY += 56;
    } else {
        if (w1 > 0) barY += 50;
        const w2 = drawMetaPill(ctx, data.location, pad, barY, width - pad * 2, palette);
        if (w2 > 0) barY += 52;
    }

    const contentH = height - barY - 62;
    if (isPortrait) {
        const imgH = 260;
        if (coverImage) {
            drawImageCover(ctx, coverImage, pad, barY, width - pad * 2, imgH, {
                radius: 20,
                zoom: imageZoom,
                offsetXPercent: imageOffsetX,
                offsetYPercent: imageOffsetY,
            });
        } else {
            drawCoverPlaceholder(ctx, pad, barY, width - pad * 2, imgH, 20, palette);
        }

        let iy = barY + imgH + 22;
        const rowH = 84;
        for (const item of data.items.slice(0, 6)) {
            if (iy + rowH > height - 66) break;
            fillRoundedRect(ctx, pad, iy, width - pad * 2, rowH, 16, palette.surface);
            strokeRoundedRect(ctx, pad, iy, width - pad * 2, rowH, 16, rgba(palette.accent, 0.22), 2);
            ctx.save();
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.font = '700 24px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.text;
            ctx.fillText(item.name, pad + 24, iy + 14, width - pad * 2 - 220);

            if (item.note) {
                ctx.font = '500 19px "Noto Sans JP", "Hiragino Sans", sans-serif';
                ctx.fillStyle = palette.muted;
                ctx.fillText(item.note, pad + 24, iy + 48, width - pad * 2 - 220);
            }

            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.font = '800 28px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.accent;
            ctx.fillText(item.price, width - pad - 24, iy + rowH / 2, 180);
            ctx.restore();
            iy += rowH + 14;
        }
    } else {
        // 横長・正方形：左にリスト、右にビジュアル
        const imgW = width === height ? 340 : 440;
        const imgX = width - pad - imgW;
        const listW = imgX - pad - 30;

        if (coverImage) {
            drawImageCover(ctx, coverImage, imgX, barY, imgW, contentH, {
                radius: 22,
                zoom: imageZoom,
                offsetXPercent: imageOffsetX,
                offsetYPercent: imageOffsetY,
            });
            strokeRoundedRect(ctx, imgX, barY, imgW, contentH, 22, rgba(palette.accent, 0.25), 2);
        } else {
            drawCoverPlaceholder(ctx, imgX, barY, imgW, contentH, 22, palette);
        }

        let iy = barY;
        const rowH = 84;
        for (const item of data.items.slice(0, 6)) {
            if (iy + rowH > barY + contentH) break;
            fillRoundedRect(ctx, pad, iy, listW, rowH, 16, palette.surface);
            strokeRoundedRect(ctx, pad, iy, listW, rowH, 16, rgba(palette.accent, 0.2), 1.5);

            ctx.save();
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.font = '700 24px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.text;
            ctx.fillText(item.name, pad + 22, iy + 14, listW - 200);

            if (item.note) {
                ctx.font = '500 19px "Noto Sans JP", "Hiragino Sans", sans-serif';
                ctx.fillStyle = palette.muted;
                ctx.fillText(item.note, pad + 22, iy + 48, listW - 200);
            }

            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.font = '800 27px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.accent;
            ctx.fillText(item.price, pad + listW - 22, iy + rowH / 2, 165);
            ctx.restore();

            iy += rowH + 14;
        }
    }

    if (data.footer && bodyH > 0) {
        ctx.save();
        ctx.font = '600 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(data.footer, pad, height - 20, width - pad * 2 - 220);
        ctx.restore();
    }
}

function drawPopGridDesign(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    options: AnnouncementRenderOptions,
): void {
    const { palette, data, coverImage, imageZoom, imageOffsetX, imageOffsetY } = options;
    const isPortrait = height > width;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);

    // 斜めストライプ背景装飾
    ctx.save();
    ctx.strokeStyle = rgba(palette.accent, 0.08);
    ctx.lineWidth = 18;
    for (let x = -height; x < width + height; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + height, height);
        ctx.stroke();
    }
    ctx.restore();

    const pad = 44;
    const cardX = pad;
    const cardY = pad;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    fillRoundedRect(ctx, cardX + 12, cardY + 12, cardW, cardH, 28, rgba(palette.accent, 0.35));
    fillRoundedRect(ctx, cardX, cardY, cardW, cardH, 28, palette.surface);
    strokeRoundedRect(ctx, cardX, cardY, cardW, cardH, 28, palette.accent, 4);

    // 上部ヘッダー
    const innerPad = 36;
    const innerX = cardX + innerPad;
    const innerW = cardW - innerPad * 2;
    let curY = cardY + innerPad;

    const thumbSize = isPortrait ? 190 : 175;
    if (coverImage) {
        drawImageCover(ctx, coverImage, innerX, curY, thumbSize, thumbSize, {
            radius: 22,
            zoom: imageZoom,
            offsetXPercent: imageOffsetX,
            offsetYPercent: imageOffsetY,
        });
        strokeRoundedRect(ctx, innerX, curY, thumbSize, thumbSize, 22, palette.accent, 3);
    } else {
        drawCoverPlaceholder(ctx, innerX, curY, thumbSize, thumbSize, 22, palette);
    }

    const headX = innerX + thumbSize + 30;
    const headW = innerX + innerW - headX;
    let hy = curY;

    if (data.badge) {
        ctx.save();
        ctx.font = '800 20px "Noto Sans JP", "Hiragino Sans", sans-serif';
        const bw = Math.min(headW, ctx.measureText(data.badge).width + 34);
        fillRoundedRect(ctx, headX, hy, bw, 36, 18, palette.accent);
        ctx.fillStyle = getContrastTextColor(palette.accent);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(data.badge, headX + bw / 2, hy + 18, bw - 20);
        ctx.restore();
        hy += 46;
    }

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `800 ${isPortrait ? 38 : 42}px "Noto Sans JP", "Hiragino Sans", sans-serif`;
    ctx.fillStyle = palette.text;
    const tH = drawWrappedText(ctx, data.title || "告知タイトル", headX, hy, headW, 48, 2);
    hy += tH + 8;

    if (data.subtitle) {
        ctx.font = '500 21px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        drawWrappedText(ctx, data.subtitle, headX, hy, headW, 30, 2);
    }
    ctx.restore();

    curY = Math.max(curY + thumbSize + 22, hy + 72);

    // メタピル
    let px = innerX;
    const w1 = drawMetaPill(ctx, data.dateTime, px, curY, innerW, palette);
    if (w1 > 0) px += w1 + 12;
    if (data.location && px + 160 < innerX + innerW) {
        drawMetaPill(ctx, data.location, px, curY, innerX + innerW - px, palette);
        curY += 54;
    } else {
        if (w1 > 0) curY += 48;
        const w2 = drawMetaPill(ctx, data.location, innerX, curY, innerW, palette);
        if (w2 > 0) curY += 52;
    }

    // グリッドアイテムカード
    const cols = isPortrait ? 1 : 2;
    const gap = 16;
    const itemW = (innerW - gap * (cols - 1)) / cols;
    const itemH = isPortrait ? 102 : 112;
    const maxItems = Math.min(data.items.length, 6);

    for (let i = 0; i < maxItems; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const ix = innerX + col * (itemW + gap);
        const iy = curY + row * (itemH + gap);
        if (iy + itemH > cardY + cardH - 64) break;

        const item = data.items[i];
        fillRoundedRect(ctx, ix, iy, itemW, itemH, 18, rgba(palette.accent, 0.08));
        strokeRoundedRect(ctx, ix, iy, itemW, itemH, 18, rgba(palette.accent, 0.3), 2);

        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = '800 23px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(item.name, ix + 20, iy + 16, itemW - 40);

        ctx.font = '800 26px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.accent;
        ctx.fillText(item.price, ix + 20, iy + 48, 160);

        if (item.note) {
            ctx.font = '500 18px "Noto Sans JP", "Hiragino Sans", sans-serif';
            ctx.fillStyle = palette.muted;
            ctx.textAlign = "right";
            ctx.fillText(item.note, ix + itemW - 20, iy + 54, itemW - 190);
        }
        ctx.restore();
    }

    if (data.footer) {
        ctx.save();
        ctx.font = '600 19px "Noto Sans JP", "Hiragino Sans", sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(data.footer, innerX, cardY + cardH - 18, innerW - 180);
        ctx.restore();
    }
}

export function renderAnnouncementCardToCanvas(
    canvas: HTMLCanvasElement,
    options: AnnouncementRenderOptions,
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

    if (options.design === "banner-showcase") {
        drawBannerShowcaseDesign(ctx, dim.width, dim.height, options);
    } else if (options.design === "pop-grid") {
        drawPopGridDesign(ctx, dim.width, dim.height, options);
    } else {
        drawFlyerSplitDesign(ctx, dim.width, dim.height, options);
    }

    drawWatermark(ctx, dim.width, dim.height, options.palette.muted, options.showWatermark);
    ctx.restore();
}
