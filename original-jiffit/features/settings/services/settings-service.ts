import apiClient from "@/services/api/client";

const productionBackendApi =
  "https://jiffit-backend-v2-igply.ondigitalocean.app/api/v1";

function getUploadApiBaseUrl() {
  if (process.env.NEXT_PUBLIC_UPLOAD_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_UPLOAD_API_BASE_URL.replace(/\/$/, "");
  }
  if (
    typeof window !== "undefined" &&
    window.location.hostname.includes("jiffit-dashboard-next")
  ) {
    return productionBackendApi;
  }
  // Empty, so apiClient's own baseURL applies. Returning "/api/v1" here made
  // axios treat the path as relative and prefix it again — on admin.jiffit.in
  // every upload went to /api/v1/api/v1/settings/upload-media and got a 404.
  return "";
}

export type SettingType = "STRING" | "JSON" | "NUMBER" | "BOOLEAN";

export interface AppSettingRow {
  key:         string;
  value:       string;
  type:        SettingType;
  category:    string;
  label:       string;
  isPublic:    boolean;
  updatedAt:   string;
  parsedValue: unknown;
}

export function listSettings(): Promise<AppSettingRow[]> {
  return apiClient.get<{ data: AppSettingRow[] }>("/settings").then((r) => r.data.data);
}

export function saveSettings(updates: { key: string; value: string }[]): Promise<AppSettingRow[]> {
  return apiClient.put<{ data: AppSettingRow[] }>("/settings", { updates }).then((r) => r.data.data);
}

export async function uploadSettingsImage(file: File, scope = "settings/customer-app"): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("scope", scope);
  const response = await apiClient.post<{ data: { imageUrl: string } }>(
    "/settings/upload-image",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data.data.imageUrl;
}

export async function uploadSettingsMedia(
  file: File,
  scope = "settings/customer-app",
): Promise<{ mediaUrl: string; imageUrl?: string; videoUrl?: string; mediaType: "IMAGE" | "VIDEO" }> {
  const formData = new FormData();
  formData.append("media", file);
  formData.append("scope", scope);
  const apiBaseUrl = getUploadApiBaseUrl();
  const response = await apiClient.post<{
    data: {
      mediaUrl: string;
      imageUrl?: string;
      videoUrl?: string;
      mediaType: "IMAGE" | "VIDEO";
    };
  }>(`${apiBaseUrl}/settings/upload-media`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}
