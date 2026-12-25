import axios from "axios";
import { clearAuthStorage, redirectToLogin } from "./utils";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export const CONTACTS_PAGE_SIZE = 50;
export const CATALOG_PAGE_SIZE = 50;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";

    const isLoginRequest = requestUrl.includes("/auth/login");
    const isAlreadyOnLogin = window.location.pathname === "/auth/login";

    if (
      (status === 401 || status === 419) &&
      !isLoginRequest &&
      !isAlreadyOnLogin
    ) {
      clearAuthStorage();
      redirectToLogin();

      return Promise.reject(new Error("نشست شما منقضی شده است."));
    }

    const errors = error?.response?.data?.errors;

    let firstValidationMessage: string | undefined;

    if (errors && typeof errors === "object") {
      const firstErrorValue = Object.values(errors)[0];

      if (Array.isArray(firstErrorValue)) {
        firstValidationMessage = firstErrorValue[0] as string;
      }
    }

    const message =
      error?.response?.data?.message ||
      firstValidationMessage ||
      error?.message ||
      "خطایی رخ داد.";

    return Promise.reject(new Error(message));
  },
);

export type SmsSettingsData = {
  sms_enabled: boolean;
  sms_mode: "pattern" | "direct";
  welcome_sms_enabled: boolean;
  welcome_sms_template: string;
  direct_welcome_sms_template: string;
  after_call_sms_enabled: boolean;
  after_call_sms_template: string;
  direct_after_call_sms_template: string;
  api_base_url: string;
  api_username: string;
  api_token: string;
  api_password: string;
  has_api_token?: boolean;
  has_api_password?: boolean;
  api_timeout: number;
  source_address_mode: "default" | "custom";
  source_address: string;
  public_source_address: string;
  dedicated_source_address: string;
  welcome_pattern_code: string;
  welcome_pattern_variables: string;
  after_call_pattern_code: string;
  after_call_pattern_variables: string;
  manual_pattern_code: string;
  manual_pattern_variables: string;
  campaign_pattern_code: string;
  campaign_pattern_variables: string;
};

export type SmsSettingsResponse = {
  success: boolean;
  message: string;
  data: SmsSettingsData;
};

export type SmsCampaignTargetGroup =
  | "gold"
  | "silver"
  | "bronze"
  | "new_customers_this_month"
  | "inactive_for_6_months";

export type SmsBulkSendPayload = {
  target_group: SmsCampaignTargetGroup;
  message: string;
};

export type SmsBulkSendResponse = {
  success: boolean;
  message: string;
  errors?: { mobile: string; message: string; provider_code?: string | null }[];
  data?: {
    campaign_id?: number;
    target_group?: SmsCampaignTargetGroup | string;
    total_recipients?: number;
    sent_count?: number;
    failed_count?: number;
    status?: string;
    sent_at?: string | null;
  };
};

export type SmsCampaignItem = {
  id: number;
  target_group?: SmsCampaignTargetGroup | string | null;
  message?: string | null;
  status?: string | null;
  total_recipients?: number | null;
  sent_count?: number | null;
  failed_count?: number | null;
  sent_by?: number | null;
  sent_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  sender?: {
    id: number;
    name?: string | null;
    username?: string | null;
  } | null;
};

export type SmsCampaignsResponse = {
  success: boolean;
  message: string;
  data: SmsCampaignItem[];
};

export type Service = {
  id: number;
  name: string;
  description: string | null;
  personnel_id: number | null;
  personnel?: Personnel | null;
  is_active: boolean;
  created_by: number | null;
  creator?: {
    id: number;
    name: string;
    username: string;
  } | null;
  created_at: string | null;
  updated_at: string | null;
};

export type ServicesMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type ServicesResponse = {
  success: boolean;
  message: string;
  data: Service[];
  meta: ServicesMeta;
};

export type ServiceResponse = {
  success: boolean;
  message: string;
  data: Service;
};

export type ServicePayload = {
  name: string;
  description?: string;
  personnel_id?: number | null;
  is_active?: boolean;
};

export type Personnel = {
  id: number;
  full_name: string;
  phone: string;
  position: string;
  created_at?: string | null;
  updated_at?: string | null;
};

export type PersonnelMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type PersonnelResponse = {
  success: boolean;
  message: string;
  data: Personnel;
};

export type PersonnelListResponse = {
  success: boolean;
  message: string;
  data: Personnel[];
  meta: PersonnelMeta;
};

export type Permission = {
  id: number;
  name: string;
  menus: string[];
};

export type ManagedUser = {
  id: number;
  name: string;
  username: string;
  mobile: string;
  permissions: string[];
};

export type UsersResponse = {
  data: ManagedUser[];
  permissions: Record<string, string>;
};

export type AuthUser = {
  id: number;
  name: string;
  username: string;
  mobile: string;
  email: string | null;
  isAdmin: boolean;
  hasPassword: boolean;
  notificationsCount?: number;
  inboxCount?: number;
  permission: Permission | null;
};

export type LoginResponse = {
  success: boolean;
  message: string;
  data?: {
    token: string;
    tokenType: string;
    user: AuthUser;
  };
};

export type ProfileResponse = {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
  };
};

export type CustomerType = "gold" | "silver" | "bronze" | "blacklist";

export type Contact = {
  id: number;
  first_name: string;
  last_name: string | null;
  gender: "male" | "female" | null;
  full_name: string;
  mobile: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  acquaintance_type: string | null;
  national_code: string | null;
  postal_code: string | null;
  address: string | null;
  birth_date: string | null;
  first_purchase_date: string | null;
  first_service_date: string | null;
  customer_type: CustomerType | null;
  service_id?: number | null; // legacy field; multi-service uses services/service_ids
  service?: { id: number; name: string } | null; // legacy response compatibility
  services?: Array<{
    id: number;
    name: string;
    is_active?: boolean;
  }>;
  description: string | null;
  created_by: number | null;
  creator?: {
    id: number;
    name: string;
    username: string;
  } | null;
  created_at: string | null;
  updated_at: string | null;
};

export type CustomerPurchase = {
  id: number;
  customer_id?: number;
  title?: string | null;
  amount?: number | string | null;
  description?: string | null;
  purchased_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type ServiceRequestsPeriod = "today" | "week" | "month";

export type ServiceRequestsMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type ServiceRequestItem = {
  id: number;
  title?: string | null;
  status?: string | null;
  description?: string | null;
  requested_at?: string | null;
  created_at?: string | null;
  service?: {
    id: number;
    name: string;
  } | null;
  customer?: {
    id: number;
    first_name?: string | null;
    last_name?: string | null;
    full_name?: string | null;
    mobile?: string | null;
  } | null;
};

export type ServiceRequestsListParams = {
  period?: ServiceRequestsPeriod;
  search?: string;
  page?: number;
  limit?: number;
};

export type ServiceRequestsListResponse = {
  success: boolean;
  data: ServiceRequestItem[];
  meta?: ServiceRequestsMeta;
  message?: string;
};

export const serviceRequestsApi = {
  list: async (
    params: ServiceRequestsListParams = {},
  ): Promise<ServiceRequestsListResponse> => {
    const response = await apiClient.get<ServiceRequestsListResponse>(
      "/service-requests",
      {
        params: {
          period: params.period || undefined,
          search: params.search || undefined,
          page: params.page || undefined,
          limit: params.limit || CATALOG_PAGE_SIZE,
        },
      },
    );

    return response.data;
  },
};

export type SmsLogsMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type SmsLog = {
  id: number;
  customer_id?: number | null;
  campaign_id?: number | null;
  mobile?: string | null;
  message?: string | null;
  sms_type?: "manual" | "welcome" | "after_call" | "campaign" | string | null;
  status?: string | null;
  provider?: string | null;
  provider_message_id?: string | null;
  provider_error_code?: string | null;
  provider_error?: string | null;
  sent_by?: number | null;
  sent_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  customer?: {
    id: number;
    first_name?: string | null;
    last_name?: string | null;
    full_name?: string | null;
    mobile?: string | null;
  } | null;
  sender?: {
    id: number;
    name?: string | null;
    username?: string | null;
  } | null;
  campaign?: {
    id: number;
    target_group?: SmsCampaignTargetGroup | string | null;
    status?: string | null;
  } | null;
};

export type SmsLogsResponse = {
  success: boolean;
  message: string;
  data: SmsLog[];
  meta: SmsLogsMeta;
};

export type ContactsMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type ContactsResponse = {
  success: boolean;
  message: string;
  data: Contact[];
  meta: ContactsMeta;
};

export type ContactResponse = {
  success: boolean;
  message: string;
  data: Contact;
};

export type ContactShowResponse = {
  success: boolean;
  message: string;
  data: {
    customer: Contact;
    serviceIds: number[];
    services: Array<{ id: number; name: string; is_active: boolean }>;
    purchases: CustomerPurchase[];
    serviceRequests: ServiceRequestItem[];
    smsLogs: SmsLog[];
  };
};

export type ContactPayload = {
  first_name: string;
  last_name?: string;
  gender?: "male" | "female" | "" | null;
  mobile: string;
  phone?: string;
  email?: string;
  company?: string;
  acquaintance_type?: string;
  national_code?: string;
  postal_code?: string;
  address?: string;
  birth_date?: string;
  first_purchase_date?: string;
  first_service_date?: string;
  customer_type?: CustomerType;
  service_ids?: number[];
  description?: string;
};

export type QuickContactPayload = {
  first_name: string;
  last_name?: string;
  gender?: "male" | "female" | "" | null;
  mobile: string;
  description?: string;
  service_ids?: number[];
};

export type IncomingCallData = {
  number: string;
  unique_id?: string | null;
  extension?: string | null;
  channel?: string | null;
  status: "ringing";
  is_new: boolean;
  customer: Contact | null;
};

export type IncomingCallResponse = {
  success: boolean;
  message: string;
  data: IncomingCallData | null;
};

export function normalizeSmsMobile(value: string) {
  const normalizedDigits = value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\D/g, "");

  const international = normalizedDigits.match(/^9*(?:0098|98)(9[0-9]{9})$/);
  if (international) return `0${international[1]}`;
  const local = normalizedDigits.match(/^9*(09[0-9]{9})$/);
  if (local) return local[1];
  const bare = normalizedDigits.match(/^9*(9[0-9]{9})$/);
  if (bare) return `0${bare[1]}`;
  return normalizedDigits;
}

export type SendSmsPayload = {
  mobile: string;
  message: string;
  customer_id?: number;
};

export type DashboardChartItem = {
  label: string;
  date: string;
  total: number;
  answered: number;
  missed: number;
  inbound: number;
  outbound: number;
};

export type DashboardStats = {
  today_calls: number;
  today_answered: number;
  today_missed: number;
  today_inbound: number;
  today_outbound: number;
  total_customers: number;
  today_new_customers: number;
  today_services: number;
  pending_services: number;
  chart: DashboardChartItem[];
  recent_calls: Array<{
    id: string;
    calldate: string;
    type: "inbound" | "outbound";
    number: string;
    extension: string | null;
    duration: number;
    billsec: number;
    disposition: string;
    disposition_fa: string;
    customer_name: string | null;
  }>;
};

export type DashboardStatsResponse = {
  success: boolean;
  message?: string;
  data: DashboardStats;
};

function cleanServicePayload(payload: ServicePayload) {
  return {
    name: payload.name.trim(),
    description: payload.description?.trim() || "",
    personnel_id: payload.personnel_id || null,
    is_active: payload.is_active ?? true,
  };
}

export const personnelApi = {
  list: async (params?: { search?: string; page?: number; limit?: number; ids?: number[] }) => {
    const response = await apiClient.get<PersonnelListResponse>("/personnel", {
      params: {
        search: params?.search || undefined,
        page: params?.page || undefined,
        limit: params?.limit || CATALOG_PAGE_SIZE,
        ids: params?.ids?.length ? params.ids.join(",") : undefined,
      },
    });

    return response.data;
  },

  show: async (id: number) => {
    const response = await apiClient.get<PersonnelResponse>(`/personnel/${id}`);
    return response.data;
  },

  create: async (payload: Omit<Personnel, "id">) => {
    const response = await apiClient.post<PersonnelResponse>("/personnel", payload);
    return response.data;
  },

  update: async (id: number, payload: Omit<Personnel, "id">) => {
    const response = await apiClient.put<PersonnelResponse>(`/personnel/${id}`, payload);
    return response.data;
  },

  remove: async (id: number) => {
    const response = await apiClient.delete(`/personnel/${id}`);
    return response.data;
  },
};

export const servicesApi = {
  list: async (params?: { search?: string; page?: number; limit?: number; ids?: number[]; activeOnly?: boolean }) => {
    const response = await apiClient.get<ServicesResponse>("/services", {
      params: {
        search: params?.search || undefined,
        page: params?.page || undefined,
        limit: params?.limit || CATALOG_PAGE_SIZE,
        ids: params?.ids?.length ? params.ids.join(",") : undefined,
        active_only: params?.activeOnly ? 1 : undefined,
      },
    });

    return response.data;
  },

  show: async (id: number) => {
    const response = await apiClient.get<ServiceResponse>(`/services/${id}`);
    return response.data;
  },

  create: async (payload: ServicePayload) => {
    const response = await apiClient.post<ServiceResponse>(
      "/services",
      cleanServicePayload(payload),
    );

    return response.data;
  },

  update: async (id: number, payload: ServicePayload) => {
    const response = await apiClient.put<ServiceResponse>(
      `/services/${id}`,
      cleanServicePayload(payload),
    );

    return response.data;
  },

  remove: async (id: number) => {
    const response = await apiClient.delete(`/services/${id}`);
    return response.data;
  },
};

function cleanContactPayload(payload: ContactPayload) {
  const cleanPayload: Record<string, string | number | number[] | null> = {
    first_name: payload.first_name.trim(),
    last_name: payload.last_name?.trim() || "",
    gender: payload.gender || null,
    mobile: payload.mobile.trim(),
    phone: payload.phone?.trim() || "",
    email: payload.email?.trim() || "",
    company: payload.company?.trim() || "",
    acquaintance_type: payload.acquaintance_type?.trim() || "",
    national_code: payload.national_code?.trim() || "",
    postal_code: payload.postal_code?.trim() || "",
    address: payload.address?.trim() || "",
    customer_type: payload.customer_type || "bronze",
    description: payload.description?.trim() || "",
  };

  if (payload.birth_date?.trim()) {
    cleanPayload.birth_date = payload.birth_date.trim();
  }

  if (payload.first_purchase_date?.trim()) {
    cleanPayload.first_purchase_date = payload.first_purchase_date.trim();
  }

  if (payload.first_service_date?.trim()) {
    cleanPayload.first_service_date = payload.first_service_date.trim();
  }

  if (payload.service_ids !== undefined) {
    cleanPayload.service_ids = Array.from(
      new Set(
        payload.service_ids.filter((id) => Number.isInteger(id) && id > 0),
      ),
    );
  }

  return cleanPayload;
}

export const authApi = {
  login: async (payload: { identity: string; password: string }) => {
    const response = await apiClient.post<LoginResponse>(
      "/auth/login",
      payload,
    );
    return response.data;
  },

  profile: async () => {
    const response = await apiClient.get<ProfileResponse>("/auth/profile");
    return response.data;
  },

  changePassword: async (payload: {
    current_password: string;
    new_password: string;
    new_password_confirmation: string;
  }) => {
    const response = await apiClient.put<{ success: boolean; message: string }>(
      "/auth/profile/password",
      payload,
    );
    return response.data;
  },

  logout: async () => {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },
};

export const contactsApi = {
  list: async (params?: { search?: string; page?: number; limit?: number; scope?: "lookup"; signal?: AbortSignal }) => {
    const response = await apiClient.get<ContactsResponse>("/customers", {
      signal: params?.signal,
      params: {
        scope: params?.scope,
        search: params?.search || undefined,
        page: params?.page || undefined,
        limit: params?.limit || CONTACTS_PAGE_SIZE,
      },
    });

    return response.data;
  },

  show: async (id: number) => {
    const response = await apiClient.get<ContactShowResponse>(
      `/customers/${id}`,
    );

    return response.data;
  },

  create: async (payload: ContactPayload) => {
    const response = await apiClient.post<ContactResponse>(
      "/customers",
      cleanContactPayload(payload),
    );

    return response.data;
  },

  quickCreate: async (payload: QuickContactPayload) => {
    const response = await apiClient.post<ContactResponse>(
      "/customers/quick-store",
      {
        first_name: payload.first_name.trim(),
        last_name: payload.last_name?.trim() || "",
        gender: payload.gender || null,
        mobile: payload.mobile.trim(),
        description: payload.description?.trim() || "",
        service_ids: payload.service_ids || [],
      },
    );

    return response.data;
  },

  update: async (id: number, payload: ContactPayload) => {
    const response = await apiClient.put<ContactResponse>(
      `/customers/${id}`,
      cleanContactPayload(payload),
    );

    return response.data;
  },

  remove: async (id: number) => {
    const response = await apiClient.delete(`/customers/${id}`);
    return response.data;
  },

  storeCallServices: async (
    id: number,
    payload: {
      mobile: string;
      incoming_call_id?: string | null;
      service_ids: number[];
    },
  ) => {
    const response = await apiClient.post<ContactResponse>(
      `/customers/${id}/call-services`,
      payload,
    );
    return response.data;
  },
};

export const usersApi = {
  list: async () => {
    const response = await apiClient.get<UsersResponse>("/users");
    return response.data;
  },
  create: async (payload: {
    name: string;
    username: string;
    mobile: string;
    password: string;
    permissions: string[];
  }) => {
    const response = await apiClient.post<{ data: ManagedUser }>("/users", payload);
    return response.data;
  },
  update: async (
    id: number,
    payload: {
      name: string;
      username: string;
      mobile: string;
      password?: string;
      permissions: string[];
    },
  ) => {
    const response = await apiClient.put<{ data: ManagedUser }>(`/users/${id}`, payload);
    return response.data;
  },
  remove: async (id: number) => {
    const response = await apiClient.delete<{ message?: string }>(`/users/${id}`);
    return response.data;
  },
};

export const voipApi = {
  incoming: async (after?: string) => {
    const response = await apiClient.get<IncomingCallResponse>("/voip/incoming", { params: { after: after || undefined } });
    return response.data;
  },

  lookup: async (number: string) => {
    const response = await apiClient.get<{
      success: boolean;
      data: { number: string; customer: Contact | null };
    }>("/voip/lookup", { params: { number } });
    return response.data;
  },

  call: async (payload: { to: string; from: string }) => {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: { to: string; from: string; status: "dialing" };
    }>("/voip/call", payload);
    return response.data;
  },
};

export const smsApi = {
  list: async (params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await apiClient.get<SmsLogsResponse>("/sms/logs", {
      params: {
        search: params?.search || undefined,
        status: params?.status || undefined,
        page: params?.page || undefined,
        limit: params?.limit || 30,
      },
    });

    return response.data;
  },

  send: async (payload: SendSmsPayload) => {
    const response = await apiClient.post("/sms/send", {
      customer_id: payload.customer_id,
      mobile: normalizeSmsMobile(payload.mobile),
      message: payload.message.trim(),
    });

    return response.data;
  },

  getSettings: async () => {
    const response = await apiClient.get<SmsSettingsResponse>("/sms/settings");
    return response.data;
  },

  updateSettings: async (payload: SmsSettingsData) => {
    const response = await apiClient.put<SmsSettingsResponse>("/sms/settings", {
      ...payload,
      api_base_url: payload.api_base_url.trim(),
      api_username: payload.api_username.trim(),
      api_password: payload.api_password || "", // empty = keep the saved secret
      api_timeout: payload.api_timeout || 15,
    });

    return response.data;
  },

  testConnection: async () => {
    const response = await apiClient.post<{success: boolean; message: string; data?: {credit: string}}>("/sms/test-connection");
    return response.data;
  },

  bulkSend: async (payload: SmsBulkSendPayload) => {
    const response = await apiClient.post<SmsBulkSendResponse>(
      "/sms/bulk-send",
      {
        target_group: payload.target_group,
        message: payload.message.trim(),
      },
    );

    return response.data;
  },

  campaigns: async () => {
    const response =
      await apiClient.get<SmsCampaignsResponse>("/sms/campaigns");
    return response.data;
  },
};

export const dashboardApi = {
  stats: async () => {
    const response =
      await apiClient.get<DashboardStatsResponse>("/dashboard/stats");
    return response.data;
  },
};

export type CallHistoryItem = {
  id: string;
  calldate: string;
  type: "inbound" | "outbound";
  number: string;
  extension: string | null;
  duration: number;
  billsec: number;
  disposition: string;
  disposition_fa: string;
  channel: string | null;
  dstchannel: string | null;
  customer: {
    id: number;
    full_name: string;
    mobile: string;
    customer_type: CustomerType | null;
  } | null;
};

export type CallHistoryStats = {
  total: number;
  answered: number;
  missed: number;
  inbound: number;
  outbound: number;
};

export type CallHistoryPeriod = "today" | "yesterday" | "week" | "month";

export type CallHistoryParams = {
  period?: CallHistoryPeriod;
  type?: "inbound" | "outbound";
  disposition?: "ANSWERED" | "NO ANSWER" | "BUSY" | "FAILED";
  search?: string;
  page?: number;
  limit?: number;
};

export type CallHistoryResponse = {
  success: boolean;
  message: string;
  data: CallHistoryItem[];
  stats: CallHistoryStats;
  meta: {
    currentPage: number;
    lastPage: number;
    perPage: number;
    total: number;
  };
};

export const callsApi = {
  history: async (
    params: CallHistoryParams = {},
  ): Promise<CallHistoryResponse> => {
    const response = await apiClient.get<CallHistoryResponse>(
      "/calls/history",
      {
        params: {
          period: params.period || undefined,
          type: params.type || undefined,
          disposition: params.disposition || undefined,
          search: params.search || undefined,
          page: params.page || undefined,
          limit: params.limit || 30,
        },
      },
    );
    return response.data;
  },
  stats: async (days: number = 7) => {
    const response = await apiClient.get<{
      success: boolean;
      message: string;
      data: {
        total_calls: number;
        answered_calls: number;
        missed_calls: number;
        inbound_calls: number;
        outbound_calls: number;
        answer_rate: number;
        chart: DashboardChartItem[];
      };
    }>("/calls/stats", { params: { days } });
    return response.data;
  },
};

export type CustomerLookup = {
  id: number;
  first_name: string;
  last_name: string | null;
  gender: "male" | "female" | null;
  full_name: string;
  mobile: string;
  phone: string | null;
  national_code: string | null;
  postal_code: string | null;
  address: string | null;
  company: string | null;
  services?: Array<{
    id: number;
    name: string;
    is_active?: boolean;
  }>;
};

export type CustomerCaseStatus = "draft" | "final";

export type CustomerCase = {
  id: number;
  case_number: string | null;
  status: CustomerCaseStatus;
  is_final: boolean;
  customer_id: number;
  customer: CustomerLookup | null;
  service_ids: number[];
  services: Array<{
    id: number;
    name: string;
    is_active?: boolean | null;
  }>;
  case_date: string | null;
  admission_type: string | null;
  mission_date: string | null;
  contact_time: string | null;
  action_time: string | null;
  subscription_code: string | null;
  caller_name: string | null;
  mission_type: string | null;
  shift: string | null;
  admission_responsible: string | null;
  national_code: string | null;
  postal_code: string | null;
  address: string | null;
  gender: "male" | "female" | null;
  age: number | null;
  medical_history: string | null;
  vehicle: string | null;
  start_km: number | string | null;
  end_km: number | string | null;
  driver_name: string | null;
  doctor_name: string | null;
  nurse_name: string | null;
  mission_report: string | null;
  equipment_materials: string | null;
  final_amount: number | string | null;
  remaining_amount: number | string | null;
  discount: number | string | null;
  received_amount: number | string | null;
  other_costs: number | string | null;
  receipt_type: string | null;
  total_amount: number | string | null;
  payment_method: "cash" | "check" | "card_reader" | "bank_transfer" | "debt" | null;
  mission_end_time: string | null;
  mission_end_date: string | null;
  doctor_recommendations: string | null;
  receiver_after_mission: string | null;
  created_by: number | null;
  creator?: {
    id: number;
    name?: string | null;
    username?: string | null;
  } | null;
  finalized_by: number | null;
  finalizedBy?: {
    id: number;
    name?: string | null;
    username?: string | null;
  } | null;
  finalized_at: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type CustomerCasePayload = {
  customer_id: number;
  service_ids?: number[];
  status?: CustomerCaseStatus;
  case_number?: string | null;
  case_date?: string | null;
  admission_type?: string | null;
  mission_date?: string | null;
  contact_time?: string | null;
  action_time?: string | null;
  subscription_code?: string | null;
  caller_name?: string | null;
  mission_type?: string | null;
  shift?: string | null;
  admission_responsible?: string | null;
  national_code?: string | null;
  postal_code?: string | null;
  address?: string | null;
  gender?: "male" | "female" | "" | null;
  age?: string | number | null;
  medical_history?: string | null;
  vehicle?: string | null;
  start_km?: string | number | null;
  end_km?: string | number | null;
  driver_name?: string | null;
  doctor_name?: string | null;
  nurse_name?: string | null;
  mission_report?: string | null;
  equipment_materials?: string | null;
  final_amount?: string | number | null;
  remaining_amount?: string | number | null;
  discount?: string | number | null;
  received_amount?: string | number | null;
  other_costs?: string | number | null;
  receipt_type?: string | null;
  total_amount?: string | number | null;
  payment_method?: "cash" | "check" | "card_reader" | "bank_transfer" | "debt" | "" | null;
  mission_end_time?: string | null;
  mission_end_date?: string | null;
  doctor_recommendations?: string | null;
  receiver_after_mission?: string | null;
};

export type CustomerCasesMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type CustomerCasesResponse = {
  success: boolean;
  message: string;
  data: CustomerCase[];
  meta: CustomerCasesMeta;
};

export type CustomerCaseResponse = {
  success: boolean;
  message: string;
  sms_warning?: string | null;
  data: CustomerCase;
};

function cleanOptionalCaseText(value?: string | null) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function cleanOptionalCaseNumber(value?: string | number | null) {
  if (value === null || value === undefined || value === "") return null;

  const normalizedDigits = String(value)
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[,\s٬،]/g, "");

  const normalized = Number(normalizedDigits);
  return Number.isFinite(normalized) ? normalized : null;
}

function cleanCustomerCasePayload(payload: CustomerCasePayload) {
  return {
    customer_id: payload.customer_id,
    service_ids: Array.from(
      new Set(
        (payload.service_ids || []).filter(
          (id) => Number.isInteger(id) && id > 0,
        ),
      ),
    ),
    status: payload.status,
    case_number: cleanOptionalCaseText(payload.case_number),
    case_date: payload.case_date === undefined ? undefined : cleanOptionalCaseText(payload.case_date),
    admission_type: cleanOptionalCaseText(payload.admission_type),
    mission_date: payload.mission_date === undefined ? undefined : cleanOptionalCaseText(payload.mission_date),
    contact_time: cleanOptionalCaseText(payload.contact_time),
    action_time: cleanOptionalCaseText(payload.action_time),
    subscription_code: cleanOptionalCaseText(payload.subscription_code),
    caller_name: cleanOptionalCaseText(payload.caller_name),
    mission_type: cleanOptionalCaseText(payload.mission_type),
    shift: cleanOptionalCaseText(payload.shift),
    admission_responsible: cleanOptionalCaseText(payload.admission_responsible),
    national_code: cleanOptionalCaseText(payload.national_code),
    postal_code: cleanOptionalCaseText(payload.postal_code),
    address: cleanOptionalCaseText(payload.address),
    gender: payload.gender || null,
    age: cleanOptionalCaseNumber(payload.age),
    medical_history: cleanOptionalCaseText(payload.medical_history),
    vehicle: cleanOptionalCaseText(payload.vehicle),
    start_km: cleanOptionalCaseNumber(payload.start_km),
    end_km: cleanOptionalCaseNumber(payload.end_km),
    driver_name: cleanOptionalCaseText(payload.driver_name),
    doctor_name: cleanOptionalCaseText(payload.doctor_name),
    nurse_name: cleanOptionalCaseText(payload.nurse_name),
    mission_report: cleanOptionalCaseText(payload.mission_report),
    equipment_materials: cleanOptionalCaseText(payload.equipment_materials),
    final_amount: cleanOptionalCaseNumber(payload.final_amount),
    remaining_amount: cleanOptionalCaseNumber(payload.remaining_amount),
    discount: cleanOptionalCaseNumber(payload.discount),
    received_amount: cleanOptionalCaseNumber(payload.received_amount),
    other_costs: cleanOptionalCaseNumber(payload.other_costs),
    receipt_type: cleanOptionalCaseText(payload.receipt_type),
    total_amount: cleanOptionalCaseNumber(payload.total_amount),
    payment_method: payload.payment_method || null,
    mission_end_time: cleanOptionalCaseText(payload.mission_end_time),
    mission_end_date: payload.mission_end_date === undefined ? undefined : cleanOptionalCaseText(payload.mission_end_date),
    doctor_recommendations: cleanOptionalCaseText(
      payload.doctor_recommendations,
    ),
    receiver_after_mission: cleanOptionalCaseText(
      payload.receiver_after_mission,
    ),
  };
}

export const casesApi = {
  list: async (params?: {
    search?: string;
    customer_id?: number;
    service_id?: number;
    status?: CustomerCaseStatus;
    payment_method?: "cash" | "check" | "card_reader" | "bank_transfer" | "debt";
    page?: number;
    limit?: number;
  }) => {
    const response = await apiClient.get<CustomerCasesResponse>("/cases", {
      params: {
        search: params?.search || undefined,
        customer_id: params?.customer_id || undefined,
        service_id: params?.service_id || undefined,
        status: params?.status || undefined,
        payment_method: params?.payment_method || undefined,
        page: params?.page || undefined,
        limit: params?.limit || 30,
      },
    });

    return response.data;
  },

  show: async (id: number) => {
    const response = await apiClient.get<CustomerCaseResponse>(`/cases/${id}`);
    return response.data;
  },

  create: async (payload: CustomerCasePayload) => {
    const response = await apiClient.post<CustomerCaseResponse>(
      "/cases",
      cleanCustomerCasePayload(payload),
    );
    return response.data;
  },

  update: async (id: number, payload: CustomerCasePayload) => {
    const response = await apiClient.put<CustomerCaseResponse>(
      `/cases/${id}`,
      cleanCustomerCasePayload(payload),
    );
    return response.data;
  },

  finalize: async (id: number) => {
    const response = await apiClient.post<CustomerCaseResponse>(
      `/cases/${id}/finalize`,
    );
    return response.data;
  },

  remove: async (id: number) => {
    const response = await apiClient.delete(`/cases/${id}`);
    return response.data;
  },
};

export default apiClient;
