import { onSettled } from "solid-js";
import { initMizunaBridge } from "../utils/mizunaBridge";

export default function MizunaBridgeBanner(props: { search?: string }) {
    onSettled(() => {
        const cleanup = initMizunaBridge(props.search);
        return cleanup;
    });

    return null;
}
