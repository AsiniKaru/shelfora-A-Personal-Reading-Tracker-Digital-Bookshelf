import { Alert, Platform, type AlertButton } from "react-native";

// react-native-web's Alert.alert is an empty function, which silently breaks
// every confirmation dialog on web. Use the browser dialogs there instead.
if (Platform.OS === "web" && typeof window !== "undefined") {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join("\n\n");

    if (!buttons || buttons.length <= 1) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }

    if (window.confirm(text)) {
      const confirmButton =
        buttons.find((button) => button.style !== "cancel") ??
        buttons[buttons.length - 1];
      confirmButton?.onPress?.();
    }
  };
}
