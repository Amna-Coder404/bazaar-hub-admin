import { notifications } from "@mantine/notifications";

export function notifySuccess(message: string) {
    notifications.show({ color: "green", title: "Done", message });
}

export function notifyError(message: string) {
    notifications.show({ color: "red", title: "Error", message });
}
