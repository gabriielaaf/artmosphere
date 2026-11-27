import { Turnstile } from "@marsidev/react-turnstile";

interface TurnstileWidgetProps {
    action: "login" | "register";
    onTokenChange: (token: string) => void;
}

function TurnstileWidget({
    action,
    onTokenChange,
}: TurnstileWidgetProps) {
    return (
        <Turnstile
            siteKey={import.meta.env.VITE_TURNSTILE_SITE_KEY}
            options={{
                theme: "dark",
                action: action,
            }}
            onSuccess={onTokenChange}
            onExpire={() => onTokenChange("")}
            onError={() => onTokenChange("")}
            onTimeout={() => onTokenChange("")}
            onUnsupported={() => onTokenChange("")}
        />
    );
}

export default TurnstileWidget;