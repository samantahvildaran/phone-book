import axios from "axios";
import { clearAuthStorage, redirectToLogin } from "./utils";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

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
  welcome_sms_enabled: boolean;
  after_call_sms_enabled: boolean;
  pattern_code: string;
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
  is_active?: boolean;
};

export type Permission = {
  id: number;
  name: string;
  menus: string[];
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
  full_name: string;
  mobile: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  acquaintance_type: string | null;
  address: string | null;
  birth_date: string | null;
  first_purchase_date: string | null;
  first_service_date: string | null;
  customer_type: CustomerType | null;
  service_id: number | null;
  service?: { id: number; name: string } | null;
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
          limit: params.limit || 30,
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
    purchases: CustomerPurchase[];
    serviceRequests: ServiceRequestItem[];
    smsLogs: SmsLog[];
  };
};

export type ContactPayload = {
  first_name: string;
  last_name?: string;
  mobile: string;
  phone?: string;
  email?: string;
  company?: string;
  acquaintance_type?: string;
  address?: string;
  birth_date?: string;
  first_purchase_date?: string;
  first_service_date?: string;
  customer_type?: CustomerType;
  service_id?: number;
  description?: string;
};

export type QuickContactPayload = {
  first_name: string;
  last_name?: string;
  mobile: string;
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
    is_active: payload.is_active ?? true,
  };
}

export const servicesApi = {
  list: async (params?: { search?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get<ServicesResponse>("/services", {
      params: {
        search: params?.search || undefined,
        page: params?.page || undefined,
        limit: params?.limit || 30,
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
  const cleanPayload: Record<string, string | number> = {
    first_name: payload.first_name.trim(),
    last_name: payload.last_name?.trim() || "",
    mobile: payload.mobile.trim(),
    phone: payload.phone?.trim() || "",
    email: payload.email?.trim() || "",
    company: payload.company?.trim() || "",
    acquaintance_type: payload.acquaintance_type?.trim() || "",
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

  if (payload.service_id) {
    cleanPayload.service_id = payload.service_id;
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

  logout: async () => {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },
};

export const contactsApi = {
  list: async (params?: { search?: string; page?: number; limit?: number }) => {
    const response = await apiClient.get<ContactsResponse>("/customers", {
      params: {
        search: params?.search || undefined,
        page: params?.page || undefined,
        limit: params?.limit || 30,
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
        mobile: payload.mobile.trim(),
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
};

export const voipApi = {
  incoming: async () => {
    const response =
      await apiClient.get<IncomingCallResponse>("/voip/incoming");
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
      mobile: payload.mobile.trim(),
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
      welcome_sms_enabled: payload.welcome_sms_enabled,
      after_call_sms_enabled: payload.after_call_sms_enabled,
      pattern_code: payload.pattern_code?.trim() || "",
    });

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

export default apiClient;
