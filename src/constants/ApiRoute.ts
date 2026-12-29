export const BASE_URL = "https://apidomain.ibigdata.in/api";
export const API_URL = "https://apidomain.ibigdata.in";

//http://localhost:5000
//https://apiwbh.ibigdata.in


export const API_ROUTES = {
  CONTACT: {
    GET_ALL: `${BASE_URL}/contact`,
    GET_BY_ID: (id: string) => `${BASE_URL}/contact/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/contact?${params}`,
    ADD: `${BASE_URL}/contact`,
    UPDATE: (id: string) => `${BASE_URL}/contact/${id}`,
    DELETE: (id: string) => `${BASE_URL}/contact/${id}`,
    DELETEALL: `${BASE_URL}/contact/delete/all`,
    CONTACTIMPORT: `${BASE_URL}/contact/import`,
    CONTACTEXCELHEADERS: `${BASE_URL}/contact/import/headers`,
    ASSIGNCONTACT: `${BASE_URL}/contact/assign`
  },
  CUSTOMER: {
    DASHBOARD_STATS_COUNT: `${BASE_URL}/customer/dashboard/stats-count`,
    LEADSOURCE_STATS: `${BASE_URL}/customer/dashboard/lead-source-stats`,
    LEADTEMPERATURE_STATS: `${BASE_URL}/customer/dashboard/lead-temperature-stats`,
    VISITER_CHART_STATS: `${BASE_URL}/customer/dashboard/visiter-chart-stats`,
    FOLLOWUP_CHART_STATS: `${BASE_URL}/customer/dashboard/followup-chart-stats`,
    FOLLOWUP_STATUS_STATS: `${BASE_URL}/customer/dashboard/followup-status-stats`,
    LOCATION_STATS: `${BASE_URL}/customer/dashboard/customer-location-stats`,
    RADAR_CHART_STATS: `${BASE_URL}/customer/dashboard/radar-chart-stats`,
    GET_ALL: `${BASE_URL}/customer`,
    GET_CUSTOMER_FIELDS_VALUES: `${BASE_URL}/customer/get-customer-fields-values`,
    GET_ALL_TOTAL: `${BASE_URL}/customer/all`,                                                                                                    
    GET_CUSTOMER_COUNT: `${BASE_URL}/customer/count`,
    GET_FAVOURITES_CUSTOMER: `${BASE_URL}/customer/favouriteS/all`,
    GET_TODAY_ALL: `${BASE_URL}/customer/today`,
    GET_BY_ID: (id: string) => `${BASE_URL}/customer/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/customer?${params}`,
    CHECKDUPLICATES: `${BASE_URL}/customer/check-duplicates`,
    ADD: `${BASE_URL}/customer`,      
    UPDATE: (id: string) => `${BASE_URL}/customer/${id}`,
    DELETE: (id: string) => `${BASE_URL}/customer/${id}`,
    DELETEALL: `${BASE_URL}/customer`,
    CUSTOMERIMPORT: `${BASE_URL}/customer/import`,
    CUSTOMEREXCELHEADERS: `${BASE_URL}/customer/import/headers`,
    ASSIGNCUSTOMER: `${BASE_URL}/customer/assign`,
    QUALIFYCUSTOMER: `${BASE_URL}/customer/qualification-agent`,
    DATAMINING: `${BASE_URL}/customer/data-mining`,
    RECOMENDCUSTOMER: `${BASE_URL}/customer/recommended-customers`,
    AGENTCALLING: `${BASE_URL}/customer/agent-call`,
    GETCALLLOGS: `${BASE_URL}/customer/getcalllogs`,
    GETCALLREPORT: `${BASE_URL}/customer/get-call-report`,
    DELETECALLLOG: (id: string) => `${BASE_URL}/customer/delete-calllog/${id}`,

    GETCLOSEDDEAL: `${BASE_URL}/customer/closed-deals`,
    GET_CLOSEDDEAL_BY_PARAMS: (params: string) => `${BASE_URL}/customer/closed-deals?${params}`,
    CLOSEDEAL: (id: string) => `${BASE_URL}/customer/close-deal/${id}`,
    REOPENDEAL: (id: string) => `${BASE_URL}/customer/reopen-deal/${id}`,

    GETARCHIEVEDCUSTOMER: `${BASE_URL}/customer/archived`,
    GET_ARCHIEVEDCUSTOMER_BY_PARAMS: (params: string) => `${BASE_URL}/customer/archived?${params}`,
    ARCHIEVECUSTOMER: `${BASE_URL}/customer/archive`,
    UNARCHIEVECUSTOMER: `${BASE_URL}/customer/unarchive`,

    ADDSHORTLIST: `${BASE_URL}/customer/shortlist`,
    GETSHORTLIST: (id: string) => `${BASE_URL}/customer/shortlist/${id}`,
    REMOVESHORTLIST: `${BASE_URL}/customer/shortlist`,
    UPDATESHORTLIST: `${BASE_URL}/customer/shortlist`,
  },
  JOURNEY: {
    // Journeys
    GET_ALL: `${BASE_URL}/journey`,
    ADD: `${BASE_URL}/journey`,
    ANALYTICS: `${BASE_URL}/journey/analytics`,

    GET_BY_ID: (id: string) => `${BASE_URL}/journey/${id}`,
    UPDATE: (id: string) => `${BASE_URL}/journey/${id}`,
    UPDATE_STATUS: (id: string) => `${BASE_URL}/journey/${id}/status`,
    DELETE: (id: string) => `${BASE_URL}/journey/${id}`,

    // Test executions
    CREATE_TEST: (id: string) => `${BASE_URL}/journey/${id}/test`,
    RUN_TEST: (id: string, executionId: string) =>
      `${BASE_URL}/journey/${id}/test/${executionId}/run`,

    // Execution history
    GET_EXECUTIONS: (id: string) => `${BASE_URL}/journey/${id}/executions`,

    // Enrollments
    ENROLL: (id: string) => `${BASE_URL}/journey/${id}/enroll`,
    RUN: (id: string) => `${BASE_URL}/journey/${id}/run`,
    GET_ENROLLMENTS: (id: string) => `${BASE_URL}/journey/${id}/enrollments`,
    GET_ENROLLMENTS_BY_PARAMS: (id: string, params: string) =>
      `${BASE_URL}/journey/${id}/enrollments?${params}`,
    GET_ENROLLMENT_BY_ID: (id: string, enrollmentId: string) =>
      `${BASE_URL}/journey/${id}/enrollments/${enrollmentId}`,
    CANCEL_ENROLLMENT: (id: string, enrollmentId: string) =>
      `${BASE_URL}/journey/${id}/enrollments/${enrollmentId}`,
    CALLING_AGENTS: `${BASE_URL}/outreach-calling/agents?activeOnly=true`,
  },
  COMPANYPROJECTS: {
    GET_ALL: `${BASE_URL}/com/pro`,
    GET_BY_ID: (id: string) => `${BASE_URL}/com/pro/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/com/pro?${params}`,
    ADD: `${BASE_URL}/com/pro`,
    UPDATE: (id: string) => `${BASE_URL}/com/pro/${id}`,
    DELETE: (id: string) => `${BASE_URL}/com/pro/${id}`,
  },
  FOLLOWUPS: {
    CUSTOMER: {
      GET_ALL: `${BASE_URL}/cus/followup`,
      GET_CUSTOMER_FOLLOWUP: (id: string) => `${BASE_URL}/cus/followup/customer/${id}`,
      GET_FOLLOWUP_By_ID: (id: string) => `${BASE_URL}/cus/followup/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/cus/followup?${params}`,
      ADD: (id: string) => `${BASE_URL}/cus/followup/${id}`,
      UPDATE: (id: string) => `${BASE_URL}/cus/followup/${id}`,
      CUSTOMER_FOLLOWUP_DELETE: (id: string) => `${BASE_URL}/cus/followup/customer/${id}`,
      FOLLOWUP_DELETE: (id: string) => `${BASE_URL}/cus/followup/${id}`,
      ADDAIFOLLOWUP: `${BASE_URL}/cus/followup/aifollowup`,
    },
    CONTACT: {
      GET_ALL: `${BASE_URL}/con/follow/add`,
      GET_CONTACT_FOLLOWUP: (id: string) => `${BASE_URL}/con/follow/add/contact/${id}`,
      GET_FOLLOWUP_By_ID: (id: string) => `${BASE_URL}/con/follow/add/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/con/follow/add?${params}`,
      ADD: (id: string) => `${BASE_URL}/con/follow/add/${id}`,
      UPDATE: (id: string) => `${BASE_URL}/con/follow/add/${id}`,
      CONTACT_FOLLOWUP_DELETE: (id: string) => `${BASE_URL}/con/follow/add/contact/${id}`,
      FOLLOWUP_DELETE: (id: string) => `${BASE_URL}/con/follow/add/${id}`,
    },
  },
  SHEDULES: {
    GET_ALL: `${BASE_URL}/sch`,
    GET_BY_ID: (id: string) => `${BASE_URL}/sch/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/sch?${params}`,
    ADD: `${BASE_URL}/sch`,
    UPDATE: (id: string) => `${BASE_URL}/sch/${id}`,
    DELETE: `${BASE_URL}/sch`,
  },
  TASK: {
    GET_ALL: `${BASE_URL}/task`,
    GET_BY_ID: (id: string) => `${BASE_URL}/task/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/task?${params}`,
    ADD: `${BASE_URL}/task`,
    UPDATE: (id: string) => `${BASE_URL}/task/${id}`,
    DELETE: `${BASE_URL}/task`,
  },
  NOTIFICATIONS: {
    GET_ALL: `${BASE_URL}/notifications`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/notifications?${params}`,
    MARK_READ: (id: string) => `${BASE_URL}/notifications/mark-read/${id}`,
    MARK_ALL_READ: `${BASE_URL}/notifications/mark-all-read`,
  },
  AIAGENT: {
    GET_ALL: `${BASE_URL}/aiagent`,
    GET_BY_ID: (id: string) => `${BASE_URL}/aiagent/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/aiagent?${params}`,
    ADD: `${BASE_URL}/aiagent`,
    UPDATE: (id: string) => `${BASE_URL}/aiagent/${id}`,
    DELETE: (id: string) => `${BASE_URL}/aiagent/${id}`,
    ASSIGNAIAGENT: `${BASE_URL}/aiagent/assign`,
    RUNWEBHOOKAGENT: `${BASE_URL}/aiagent/run-webhook-agent`,
    COMPARE_PRODUCT_PRICE: `${BASE_URL}/aiagent/compare-product-price`,
  },
  TABBLY: {
    GETCURRENTAGENT: `${BASE_URL}/tabbly/current-agent`,
    GETAGENTVOICES: `${BASE_URL}/tabbly/agent-voices`,
    UPDATEAGENT: `${BASE_URL}/tabbly/update-agent`,
  },
  SARVAM: {
    TRIGGER_CALL: `${BASE_URL}/sarvam/triggerCall`,
    SYNC_CALL_LOGS: `${BASE_URL}/sarvam/sync-call-logs`,
    AUDIO: `${BASE_URL}/sarvam/audio`,

    // New Config Routes
    CONFIG: `${BASE_URL}/sarvam/config`,
    CONFIG_SET_ACTIVE: (id: string) => `${BASE_URL}/sarvam/config/${id}/active`,

    CALL_REPORT: `${BASE_URL}/sarvam/call-report`,

    // If you plan to add endpoints to get call logs later, you can add them here:
    // GET_CALL_LOGS: `${BASE_URL}/sarvam/logs`,
  },

  SALESSCRIPT: {
    GET_ALL: `${BASE_URL}/salesscript`,
    GET_BY_ID: (id: string) => `${BASE_URL}/salesscript/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/salesscript?${params}`,
    ADD: `${BASE_URL}/salesscript`,
    UPDATE: (id: string) => `${BASE_URL}/salesscript/${id}`,
    DELETE: (id: string) => `${BASE_URL}/salesscript/${id}`,
  },
  SOCIALCONTENT: {
    REDDIT: {
      GET_BY_QUERY: (query: string) => `${BASE_URL}/social-content/reddit/${query}`,
    },
    FACEBOOK: {
      GET_ALL_POST: `${BASE_URL}/social-content/facebook`,
      GET_BY_QUERY: (query: string) => `${BASE_URL}/social-content/facebook/${query}`,
      SCRAPP_NEW_POSTS: `${BASE_URL}/social-content/facebook/scrap-new`
    },
    INSTAGRAM: {
      GET_ALL_POST: `${BASE_URL}/social-content/instagram`,
      GET_BY_QUERY: (query: string) => `${BASE_URL}/social-content/instagram/${query}`,
      SCRAPP_NEW_POSTS: `${BASE_URL}/social-content/instagram/scrap-new`
    },
    LINKEDIN: {
      GET_ALL_CONTENT: `${BASE_URL}/social-content/linkedin`,
      GET_BY_QUERY: (query: string) => `${BASE_URL}/social-content/linkedin/${encodeURIComponent(query)}`,
      SCRAPE_NEW_CONTENT: `${BASE_URL}/social-content/linkedin/scrap-new`
    },
    MINEDLEAD: {
      SAVE: `${BASE_URL}/social-content/minedlead/save`,
      GET: `${BASE_URL}/social-content/minedlead/get`,
      GET_BY_QUERY: (params: string) => `${BASE_URL}/social-content/minedlead/get?${params}`,
      CONVERT: `${BASE_URL}/social-content/minedlead/convert`,
    }
  },
  SOCIALMEDIA: {
    INSTAGRAM: {
      GET_LIVE_POST: `${BASE_URL}/social-auth/get-instagram-posts`,
      GET_ANALYTICS: `${BASE_URL}/social-auth/get-instagram-analytics`,
      DISCONNECT_ACCOUNT: `${BASE_URL}/social-auth/disconnect-instagram`,
      SCHEDULE_POST: `${BASE_URL}/social-auth/schedule-instagram-post`,
      GET_SCHEDULED_POST: (params: string) => `${BASE_URL}/social-auth/scheduled-posts-data?platform=${params}`,

    },
    FACEBOOK: {
      GET_LIVE_POST: `${BASE_URL}/social-auth/get-facebook-posts`,
      GET_ANALYTICS: `${BASE_URL}/social-auth/get-facebook-analytics`,
      DISCONNECT_ACCOUNT: `${BASE_URL}/social-auth/disconnect-facebook`,
      SCHEDULE_POST: `${BASE_URL}/social-auth/schedule-facebook-post`,
      GET_SCHEDULED_POST: (params: string) => `${BASE_URL}/social-auth/scheduled-posts-data?platform=${params}`,
    },
    WHATSAPP: {
      // Meta WhatsApp Endpoints
      CONNECT_META_WHATSAPP: `${BASE_URL}/social-auth/connect-meta-whatsapp`,
      DISCONNECT_META_WHATSAPP: `${BASE_URL}/social-auth/disconnect-meta-whatsapp`,
      CHECK_META_WHATSAPP_STATUS: `${BASE_URL}/social-auth/check-meta-whatsapp`,
      CONNECT_META_WHATSAPP_ADMIN: `${BASE_URL}/social-auth/connect-meta-whatsapp-admin`,

      //meta templates
      GET_META_TEMPLATES: `${BASE_URL}/social-auth/meta-templates`,
      SEND_META_TEMPLATE: `${BASE_URL}/social-auth/send-meta-template`,
      VERIFY_META_TEMPLATE: `${BASE_URL}/social-auth/verify-meta-template`,

      //meta campaigns
      META_CAMPAIGNS: `${BASE_URL}/social-auth/meta-campaigns`,
      START_META_CAMPAIGN: (campaignId: string) => `${BASE_URL}/social-auth/meta-campaigns/${campaignId}/start`,
      DELETE_META_CAMPAIGN: (campaignId: string) => `${BASE_URL}/social-auth/meta-campaigns/${campaignId}`,

      //meta inbox
      META_INBOX_SUMMARY: `${BASE_URL}/social-auth/meta-inbox/summary`,
      META_INBOX_OPENCHAT: (key: string) => `${BASE_URL}/social-auth/meta-inbox/chat/${key}`,
      META_SEND_MESSAGE: `${BASE_URL}/social-auth/send-meta-message`,
      META_SEND_TEMPLATE: `${BASE_URL}/social-auth/send-meta-template`,
      META_OVERVIEW_STATS: `${BASE_URL}/social-auth/meta-overview-stats`,
      META_CAMPAIGN_INSIGHTS: (campaignId: string) => `${BASE_URL}/social-auth/meta-campaigns/${campaignId}/insights`,

    },
    AUTOSOCIALAGENT: {
      RUN: `${BASE_URL}/social-auth/auto-social-agent`
    },
  },
  MASTERS: {
    CAMPAIGN: {
      GET_ALL: `${BASE_URL}/mas/cam`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/cam/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/cam?${params}`,
      ADD: `${BASE_URL}/mas/cam`,
      UPDATE: (id: string) => `${BASE_URL}/mas/cam/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/cam/${id}`,
    },
    TYPES: {
      GET_ALL: `${BASE_URL}/mas/type`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/type/${id}`,
      GET_ALL_BY_CAMPAIGN: (id: string) => `${BASE_URL}/mas/type/campaign/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/type?${params}`,
      ADD: `${BASE_URL}/mas/type`,
      UPDATE: (id: string) => `${BASE_URL}/mas/type/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/type/${id}`,
      DELETEALL: `${BASE_URL}/mas/type`,
    },
    SUBTYPE: {
      GET_ALL: `${BASE_URL}/mas/sub`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/sub/${id}`,
      GET_ALL_BY_CAMPAIGN_AND_TYPE: (campaignid: string, typeid: string) => `${BASE_URL}/mas/sub/filter/${campaignid}/${typeid}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/sub?${params}`,
      ADD: `${BASE_URL}/mas/sub`,
      UPDATE: (id: string) => `${BASE_URL}/mas/sub/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/sub/${id}`,
      DELETEALL: `${BASE_URL}/mas/sub`,
    },
    CITY: {
      GET_ALL: `${BASE_URL}/mas/city`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/city/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/city?${params}`,
      ADD: `${BASE_URL}/mas/city`,
      UPDATE: (id: string) => `${BASE_URL}/mas/city/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/city/${id}`,
    },
    LOCATION: {
      GET_ALL: `${BASE_URL}/mas/loc`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/loc/${id}`,
      GET_ALL_BY_CITY: (id: string) => `${BASE_URL}/mas/loc/city/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/loc?${params}`,
      ADD: `${BASE_URL}/mas/loc`,
      UPDATE: (id: string) => `${BASE_URL}/mas/loc/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/loc/${id}`,
      DELETEALL: `${BASE_URL}/mas/loc`,
    },
    SUBLOCATION: {
      GET_ALL: `${BASE_URL}/mas/subloc`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/subloc/${id}`,
      GET_ALL_BY_CITY_LOCATION: (cityId: string, locationId: string) => `${BASE_URL}/mas/subloc/cityloc/${cityId}/${locationId}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/subloc?${params}`,
      ADD: `${BASE_URL}/mas/subloc`,
      UPDATE: (id: string) => `${BASE_URL}/mas/subloc/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/subloc/${id}`,
      DELETEALL: `${BASE_URL}/mas/subloc`,
    },
    FACILITIES: {
      GET_ALL: `${BASE_URL}/mas/fac`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/fac/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/fac?${params}`,
      ADD: `${BASE_URL}/mas/fac`,
      UPDATE: (id: string) => `${BASE_URL}/mas/fac/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/fac/${id}`,
    },
    AMENITIES: {
      GET_ALL: `${BASE_URL}/mas/amen`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/amen/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/amen?${params}`,
      ADD: `${BASE_URL}/mas/amen`,
      UPDATE: (id: string) => `${BASE_URL}/mas/amen/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/amen/${id}`,
    },
    BUILDERSLIDERS: {
      GET_ALL: `${BASE_URL}/mas/buil`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/buil/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/buil?${params}`,
      ADD: `${BASE_URL}/mas/buil`,
      UPDATE: (id: string) => `${BASE_URL}/mas/buil/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/buil/${id}`,
    },
    FUNCTIONALAREA: {
      GET_ALL: `${BASE_URL}/mas/func`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/func/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/func?${params}`,
      ADD: `${BASE_URL}/mas/func`,
      UPDATE: (id: string) => `${BASE_URL}/mas/func/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/func/${id}`,
    },
    INDUSTRIES: {
      GET_ALL: `${BASE_URL}/mas/ind`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/ind/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/ind?${params}`,
      ADD: `${BASE_URL}/mas/ind`,
      UPDATE: (id: string) => `${BASE_URL}/mas/ind/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/ind/${id}`,
    },
    ROLE: {
      GET_ALL: `${BASE_URL}/mas/role`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/role/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/role?${params}`,
      ADD: `${BASE_URL}/mas/role`,
      UPDATE: (id: string) => `${BASE_URL}/mas/role/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/role/${id}`,
    },
    CONTACTCAMPAIGN: {
      GET_ALL: `${BASE_URL}/mas/contactcampaign`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/contactcampaign/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/contactcampaign?${params}`,
      ADD: `${BASE_URL}/mas/contactcampaign`,
      UPDATE: (id: string) => `${BASE_URL}/mas/contactcampaign/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/contactcampaign/${id}`,
    },
    CONTACTTYPE: {
      GET_ALL: `${BASE_URL}/mas/contacttype`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/contacttype/${id}`,
      GET_ALL_BY_CAMPAIGN: (id: string) => `${BASE_URL}/mas/contacttype/campaign/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/contacttype?${params}`,
      ADD: `${BASE_URL}/mas/contacttype`,
      UPDATE: (id: string) => `${BASE_URL}/mas/contacttype/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/contacttype/${id}`,
    },
    REFERENCES: {
      GET_ALL: `${BASE_URL}/mas/ref`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/ref/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/ref?${params}`,
      ADD: `${BASE_URL}/mas/ref`,
      UPDATE: (id: string) => `${BASE_URL}/mas/ref/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/ref/${id}`,
    },
    LEADTYPE: {
      GET_ALL: `${BASE_URL}/mas/leadtype`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/leadtype/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/leadtype?${params}`,
      ADD: `${BASE_URL}/mas/leadtype`,
      UPDATE: (id: string) => `${BASE_URL}/leadtype/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/leadtype/${id}`,
    },
    PRICE: {
      GET_ALL: `${BASE_URL}/mas/price`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/price/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/price?${params}`,
      ADD: `${BASE_URL}/mas/price`,
      UPDATE: (id: string) => `${BASE_URL}/mas/price/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/price/${id}`,
    },
    CUSTOMERFIELDS: {
      GET_ALL: `${BASE_URL}/mas/customerFields`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/customerFields/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/customerFields?${params}`,
      ADD: `${BASE_URL}/mas/customerFields`,
      UPDATE: (id: string) => `${BASE_URL}/mas/customerFields/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/customerFields/${id}`,
    },

    // 🔹 NEW MASTER MODULES ADDED BELOW 🔹
    EXPENSES: {
      GET_ALL: `${BASE_URL}/mas/exp`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/exp/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/exp?${params}`,
      ADD: `${BASE_URL}/mas/exp`,
      UPDATE: (id: string) => `${BASE_URL}/mas/exp/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/exp/${id}`,
    },
    INCOME: {
      GET_ALL: `${BASE_URL}/mas/inc`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/inc/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/inc?${params}`,
      ADD: `${BASE_URL}/mas/inc`,
      UPDATE: (id: string) => `${BASE_URL}/mas/inc/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/inc/${id}`,
    },
    STATUSTYPE: {
      GET_ALL: `${BASE_URL}/mas/statustype`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/statustype/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/statustype?${params}`,
      ADD: `${BASE_URL}/mas/statustype`,
      UPDATE: (id: string) => `${BASE_URL}/mas/statustype/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/statustype/${id}`,
    },
    CONTACTSTATUSTYPE: {
      GET_ALL: `${BASE_URL}/mas/con/statustype`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/con/statustype/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/con/statustype?${params}`,
      ADD: `${BASE_URL}/mas/con/statustype`,
      UPDATE: (id: string) => `${BASE_URL}/mas/con/statustype/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/con/statustype/${id}`,
    },
    PAYMENTS: {
      GET_ALL: `${BASE_URL}/mas/payments`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/payments/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/payments?${params}`,
      ADD: `${BASE_URL}/mas/payments`,
      UPDATE: (id: string) => `${BASE_URL}/mas/payments/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/payments/${id}`,
    },
    SMS: {
      GET_ALL: `${BASE_URL}/mas/sms`,
      GET_BY_ID: (id: string) => `${BASE_URL}/mas/sms/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/mas/sms?${params}`,
      ADD: `${BASE_URL}/mas/sms`,
      UPDATE: (id: string) => `${BASE_URL}/mas/sms/${id}`,
      DELETE: (id: string) => `${BASE_URL}/mas/sms/${id}`,
    },
    MAIL: {
      GET_ALL: `${BASE_URL}/v1/templates?type=email`,
      GET_BY_ID: (id: string) => `${BASE_URL}/v1/templates/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/v1/templates?${params}`,
      ADD: `${BASE_URL}/v1/templates`,
      UPDATE: (id: string) => `${BASE_URL}/v1/templates/${id}`,
      DELETE: (id: string) => `${BASE_URL}/v1/templates/${id}`,
      MAILALL: `${BASE_URL}/v1/messages/email`,
      FILEUPLOAD: `${BASE_URL}/v1/messages/uploads/file`,
      SEND_EMAIL_VIA_AI: `${BASE_URL}/v1/messages/send-email-via-ai`,

      EMAIL_CONNECTION: `${BASE_URL}/v1/messages/email-connection`,               // GET (status) · POST (connect) · DELETE (disconnect)
      EMAIL_CONNECTION_TEST: `${BASE_URL}/v1/messages/email-connection/test`,     // POST (detect + verify, saves nothing)
      EMAIL_CONNECTION_VERIFY: `${BASE_URL}/v1/messages/email-connection/verify`, // POST (verify, saves if successful)
      EMAIL_CONNECTION_SEND_TEST: `${BASE_URL}/v1/messages/email-connection/send-test`, // POST (send test email)`


      EMAIL_INBOX_STATUS: `${BASE_URL}/v1/messages/email/inbox/status`,
      EMAIL_INBOX_SYNC: `${BASE_URL}/v1/messages/email/inbox/sync`,
      EMAIL_INBOX_MESSAGES: `${BASE_URL}/v1/messages/email/inbox/messages`,                 // GET (list) · PATCH (read/star, bulk)
      EMAIL_INBOX_MESSAGE: (id: string) => `${BASE_URL}/v1/messages/email/inbox/messages/${id}`,
      EMAIL_INBOX_ATTACHMENT: (id: string, index: number) =>
        `${BASE_URL}/v1/messages/email/inbox/messages/${id}/attachments/${index}`,


      EMAIL_INBOX_SEND: `${BASE_URL}/v1/messages/email/inbox/send`,
      EMAIL_INBOX_REPLY: `${BASE_URL}/v1/messages/email/inbox/reply`,
      EMAIL_INBOX_BATCH: (id: string) => `${BASE_URL}/v1/messages/email/inbox/batches/${id}`,
      EMAIL_INBOX_BATCH_CANCEL: (id: string) => `${BASE_URL}/v1/messages/email/inbox/batches/${id}/cancel`,

      EMAIL_SENT: `${BASE_URL}/v1/messages/inbox/sent`,
      EMAIL_SENT_ONE: (id: string) => `${BASE_URL}/v1/messages/inbox/sent/${id}`,
    },
    WHATSAPP: {
      GET_ALL: `${BASE_URL}/v1/templates?type=whatsapp`,
      GET_BY_ID: (id: string) => `${BASE_URL}/v1/templates/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/v1/templates?${params}`,
      ADD: `${BASE_URL}/v1/templates`,
      UPDATE: (id: string) => `${BASE_URL}/v1/templates/${id}`,
      DELETE: (id: string) => `${BASE_URL}/v1/templates/${id}`,
      WHATSAPPALL: `${BASE_URL}/v1/messages/whatsapp`,
      WHATSAPP_CONNECTION_STATUS: `${BASE_URL}/v1/messages/whatsapp-connection-status`,
      WHATSAPP_CONNECTION_LOGOUT: `${BASE_URL}/v1/messages/whatsapp-connection-logout`,
      WHATSAPP_STOP_IDLE: `${BASE_URL}/v1/messages/whatsapp-stop-idle`,
      WHATSAPP_CONNECTION_PAIRING_CODE: `${BASE_URL}/v1/messages/whatsapp-connection-pairing-code`,
      WHATSAPP_PROPERTIES: `${BASE_URL}/v1/messages/whatsapp/send-properties`,
      WHATSAPP_DIRECT_MESSAGE: `${BASE_URL}/v1/messages/whatsapp/direct-message`,
    },
    CALL: {
      CALLCUSTOMER: `${BASE_URL}/v1/messages/call`
    }
  },
  SETTINGS: {
    CUSTOMERFIELDLABEL: {
      GET_ALL: `${BASE_URL}/customerfieldlabels`,
      UPDATE: `${BASE_URL}/customerfieldlabels`,
    }
  },
  FINANCIAL: {
    INCOMEMARKETING: {
      GET_ALL: `${BASE_URL}/fin/inc`,
      GET_BY_ID: (id: string) => `${BASE_URL}/fin/inc/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/fin/inc?${params}`,
      ADD: `${BASE_URL}/fin/inc`,
      UPDATE: (id: string) => `${BASE_URL}/fin/inc/${id}`,
      DELETE: (id: string) => `${BASE_URL}/fin/inc/${id}`,
    },
    EXPENSEMARKETING: {
      GET_ALL: `${BASE_URL}/fin/exp`,
      GET_BY_ID: (id: string) => `${BASE_URL}/fin/exp/${id}`,
      GET_BY_PARAMS: (params: string) => `${BASE_URL}/fin/exp?${params}`,
      ADD: `${BASE_URL}/fin/exp`,
      UPDATE: (id: string) => `${BASE_URL}/fin/exp/${id}`,
      DELETE: (id: string) => `${BASE_URL}/fin/exp/${id}`,
    }
  },
  FAVOURITES: {
    GET_ALL: `${BASE_URL}/favourites`,
    GET_BY_ID: (id: string) => `${BASE_URL}/favourites/${id}`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/favourites?${params}`,
    ADD: `${BASE_URL}/favourites`,
    UPDATE: (id: string) => `${BASE_URL}/favourites/${id}`,
    DELETE: (id: string) => `${BASE_URL}/favourites/${id}`,
  },
  VIDEOPROJECT: {

    ADDPHOTOS: `${BASE_URL}/video-project/photos`,
    GENERATESCRIPT: `${BASE_URL}/video-project/script`,
    RENDER: `${BASE_URL}/video-project/render`,
  },
  BRAND: {
    GET: `${BASE_URL}/brand/get`,
    UPDATE: `${BASE_URL}/brand/update`,
  },



  ACTIVITY: {
    GETFEED: `${BASE_URL}/activity/feed`,
    GETSUMMARY: `${BASE_URL}/activity/summary`,
    GETUSERS: `${BASE_URL}/activity/users`,
    GETTIMELINE: (adminId: string) => `${BASE_URL}/activity/timeline/${adminId}`,
    GETCUSTOMERS: `${BASE_URL}/activity/customers`,
    GETFOLLOWUPS: `${BASE_URL}/activity/followups`,
    GETRECORD: (entity: string, id: string) => `${BASE_URL}/activity/record/${entity}/${id}`,
  },

  OUTREACHCAMPAIGN: {
    // campaign CRUD
    GET_ALL: `${BASE_URL}/outreach-campaign`,
    GET_BY_PARAMS: (params: string) => `${BASE_URL}/outreach-campaign?${params}`,
    GET_BY_ID: (id: string) => `${BASE_URL}/outreach-campaign/${id}`,
    ADD: `${BASE_URL}/outreach-campaign`,
    UPDATE: (id: string) => `${BASE_URL}/outreach-campaign/${id}`,
    DELETE: (id: string) => `${BASE_URL}/outreach-campaign/${id}`,

    // run now + reports
    RUN: (id: string) => `${BASE_URL}/outreach-campaign/${id}/run`,
    RUNS: (id: string, params: string = "") =>
      `${BASE_URL}/outreach-campaign/${id}/runs${params ? `?${params}` : ""}`,
    RUN_BY_ID: (id: string, runId: string, params: string = "") =>
      `${BASE_URL}/outreach-campaign/${id}/runs/${runId}${params ? `?${params}` : ""}`,
    CANCEL_RUN: (id: string, runId: string) =>
      `${BASE_URL}/outreach-campaign/${id}/runs/${runId}/cancel`,

    // schedules (alarms)
    SCHEDULES: (id: string) => `${BASE_URL}/outreach-campaign/${id}/schedules`,
    SCHEDULE_BY_ID: (id: string, scheduleId: string) =>
      `${BASE_URL}/outreach-campaign/${id}/schedules/${scheduleId}`,
  },

  OUTREACHCALLING: {
    VOICES: `${BASE_URL}/outreach-calling/voices`,

    AGENTS: {
      BASE: `${BASE_URL}/outreach-calling/agents`,
      LIST: (params?: string) =>
        `${BASE_URL}/outreach-calling/agents${params ? `?${params}` : ""}`,
      BY_ID: (id: string) => `${BASE_URL}/outreach-calling/agents/${id}`,
    },

    CALLS: {
      START: `${BASE_URL}/outreach-calling/calls/start`,
      LIST: (params?: string) =>
        `${BASE_URL}/outreach-calling/calls${params ? `?${params}` : ""}`,
      BY_ID: (id: string) => `${BASE_URL}/outreach-calling/calls/${id}`,
      REPORT: (params?: string) =>
        `${BASE_URL}/outreach-calling/calls/report${params ? `?${params}` : ""}`,
    },

    WEBHOOK: {
      SETTINGS: `${BASE_URL}/outreach-calling/webhook-settings`,
      LOGS: (params?: string) =>
        `${BASE_URL}/outreach-calling/webhook-logs${params ? `?${params}` : ""}`,
    },

    INCOMING_FORWARD: {
      BASE: `${BASE_URL}/outreach-calling/incoming-forward`,
      BY_ID: (id: string) => `${BASE_URL}/outreach-calling/incoming-forward/${id}`,
      LOGS: (params?: string) =>
        `${BASE_URL}/outreach-calling/incoming-forward/logs${params ? `?${params}` : ""}`,
    },

    USAGE: {
      REPORT: (params?: string) =>
        `${BASE_URL}/outreach-calling/usage${params ? `?${params}` : ""}`,
      BALANCE: `${BASE_URL}/outreach-calling/usage/balance`,
    },

    KEYS: `${BASE_URL}/outreach-calling/keys`,
  },


  CHANNELTRACKING: {
    STATS: (params: string) => `${BASE_URL}/channel-tracking/stats?${params}`,

    // per-lead channel history + overview (POST)
    LEADS: `${BASE_URL}/channel-tracking/leads`,
    LOGS: `${BASE_URL}/channel-tracking/logs`,
  },


  ADMIN: {
    // Public Routes
    SIGNUP: `${BASE_URL}/admin/signup`,
    LOGIN: `${BASE_URL}/admin/login`,
    LOGOUT: `${BASE_URL}/admin/logout`,
    AI: {
      SAVE_API_KEY: `${BASE_URL}/admin/ai/save-api-key`,
      GET_ALL: `${BASE_URL}/admin/ai/get-all`,
      UPDATE_API_KEY: (id: string) => `${BASE_URL}/admin/ai/update-api-key/${id}`,
      DELETE_API_KEY: (id: string) => `${BASE_URL}/admin/ai/delete-api-key/${id}`
    },

    // Protected Routes
    CHECK: `${BASE_URL}/admin/check`,

    // 👤 Admin Management
    CREATE: `${BASE_URL}/admin/create`,
    GET_ALL: `${BASE_URL}/admin/all`,
    GET_BY_ID: (id: String) => `${BASE_URL}/admin/${id}`,
    UPDATE_DETAILS: (id: String) => `${BASE_URL}/admin/${id}/details`,
    UPDATE_PASSWORD: (id: String) => `${BASE_URL}/admin/${id}/password`,
    DEVLOGIN: `${BASE_URL}/admin/mode/dev/login`,
    DELETE: (id: String) => `${BASE_URL}/admin/${id}`,
    MY_ACTIVE_AGENTS: `${BASE_URL}/admin/my-active-agents`,

    GENERATE_CRM_API_KEY: `${BASE_URL}/admin/generate-crm-api-key`,
    DELETE_CRM_API_KEY: (keyId: string) => `${BASE_URL}/admin/crm-api-key/${keyId}`,
    GET_CRM_API_KEYS: `${BASE_URL}/admin/crm-api-keys`
  },

  REQUESTUSER: {
    SIGNUP: `${BASE_URL}/user/newusersignup`,
    GET_ALL: `${BASE_URL}/user/newusers`,
    ACCEPTREQUEST: (id: String) => `${BASE_URL}/user/newusers/${id}`,
    DENYREQUEST: (id: String) => `${BASE_URL}/user/newusers/${id}`
  },

  GDRIVE: {
    AUTH_URL: `${BASE_URL}/gdrive/auth-url`,
    STATUS: `${BASE_URL}/gdrive/status`,
    DISCONNECT: `${BASE_URL}/gdrive/disconnect`,
    DOCUMENTS: `${BASE_URL}/gdrive/documents`,
    DELETE_DOCUMENT: (id: string) => `${BASE_URL}/gdrive/documents/${id}`,
    STREAM_DOCUMENT: (id: string, download = false) =>
      `${BASE_URL}/gdrive/documents/${id}/stream${download ? "?download=true" : ""}`,
  },

  APIFY: {
    BASE: `${BASE_URL}/apify-config`,
    BY_ID: (id: string) => `${BASE_URL}/apify-config/${id}`,
    SET_DEFAULT: (id: string) => `${BASE_URL}/apify-config/${id}/default`,
    TEST: (id: string) => `${BASE_URL}/apify-config/${id}/test`,
  },

  RAG: {
    REINDEX_DOCUMENT: (id: string) => `${BASE_URL}/rag/documents/${id}/reindex`,
    RAG_ASK: `${BASE_URL}/rag/ai/ask`,
  }
};


