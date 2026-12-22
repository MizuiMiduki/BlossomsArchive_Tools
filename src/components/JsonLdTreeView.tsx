import { createSignal, For, Show } from "solid-js";
import type { JsonLdTreeNode } from "../utils/jsonLd";

/**
 * JSON-LD ツリーの1ノードを表示する再帰コンポーネント
 */
export function TreeNodeView(props: {
    node: JsonLdTreeNode;
    searchTerm: string;
    level: number;
}) {
    const [isExpanded, setIsExpanded] = createSignal(props.level < 1);

    const hasChildren = () =>
        Boolean(props.node.children && props.node.children.length > 0);

    const isMatch = () => {
        const term = props.searchTerm.trim().toLowerCase();
        if (!term) return true;
        if (props.node.key.toLowerCase().includes(term)) return true;
        if (props.node.schemaType?.toLowerCase().includes(term)) return true;
        if (
            props.node.value !== null &&
            String(props.node.value).toLowerCase().includes(term)
        )
            return true;
        return false;
    };

    const toggle = () => {
        if (hasChildren()) {
            setIsExpanded((prev) => !prev);
        }
    };

    return (
        <Show when={isMatch()}>
            <div
                class="ba-mono ba-text-sm"
                style={{
                    "border-left": "2px solid var(--ba-border)",
                    "padding-left": "0.75rem",
                    "margin-block": "0.25rem",
                    "margin-left": `${Math.min(props.level * 12, 96)}px`,
                }}
            >
                <div
                    class="ba-flex ba-flex-wrap ba-items-center ba-gap-2"
                    style={{ padding: "0.25rem 0.5rem", "border-radius": "var(--ba-radius-sm)" }}
                >
                    <Show
                        when={hasChildren()}
                        fallback={
                            <span
                                class="ba-text-center ba-text-muted"
                                style={{ width: "1.25rem", display: "inline-block" }}
                            >
                                •
                            </span>
                        }
                    >
                        <button
                            type="button"
                            class="ba-btn ba-btn--ghost ba-btn--xs ba-btn--square"
                            onClick={toggle}
                            aria-label={isExpanded() ? `${props.node.key} を折りたたむ` : `${props.node.key} を展開する`}
                        >
                            {isExpanded() ? "▼" : "▶"}
                        </button>
                    </Show>

                    <span class="ba-font-bold ba-text-primary ba-break-all">
                        {props.node.key}:
                    </span>

                    <Show when={props.node.schemaType}>
                        <Show
                            when={props.node.schemaUrl}
                            fallback={
                                <span
                                    class="ba-badge ba-badge--outline"
                                    style={{ "border-color": "var(--ba-primary)", color: "var(--ba-primary)" }}
                                >
                                    {props.node.schemaType}
                                </span>
                            }
                        >
                            <a
                                href={props.node.schemaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="ba-badge ba-badge--outline"
                                style={{ "border-color": "var(--ba-primary)", color: "var(--ba-primary)" }}
                                title={`Schema.org ${props.node.schemaType} の定義を確認`}
                            >
                                {props.node.schemaType} ↗
                            </a>
                        </Show>
                    </Show>

                    <Show when={props.node.valueType === "object"}>
                        <span class="ba-text-xs ba-text-muted">
                            &#123;{props.node.itemCount} プロパティ&#125;
                        </span>
                    </Show>
                    <Show when={props.node.valueType === "array"}>
                        <span class="ba-text-xs ba-text-muted">
                            [{props.node.itemCount} 要素]
                        </span>
                    </Show>
                    <Show when={props.node.valueType === "string"}>
                        <span class="ba-text-success ba-break-all" style={{ "font-weight": 500 }}>
                            "{String(props.node.value)}"
                        </span>
                    </Show>
                    <Show when={props.node.valueType === "number"}>
                        <span class="ba-text-warning ba-font-bold">
                            {String(props.node.value)}
                        </span>
                    </Show>
                    <Show when={props.node.valueType === "boolean"}>
                        <span class="ba-font-bold" style={{ color: "var(--ba-info)" }}>
                            {String(props.node.value)}
                        </span>
                    </Show>
                    <Show when={props.node.valueType === "null"}>
                        <span class="ba-text-muted" style={{ "font-style": "italic" }}>null</span>
                    </Show>
                </div>

                <Show when={hasChildren() && isExpanded()}>
                    <div style={{ "margin-top": "0.25rem" }}>
                        <For each={props.node.children}>
                            {(child) => (
                                <TreeNodeView
                                    node={child}
                                    searchTerm={props.searchTerm}
                                    level={props.level + 1}
                                />
                            )}
                        </For>
                    </div>
                </Show>
            </div>
        </Show>
    );
}
