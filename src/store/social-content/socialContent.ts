import { API_ROUTES } from "@/constants/ApiRoute";
import { SocialPost, SourceType, toLeadPayload } from "./socialContent.interface";


export const getRedditPosts = async (query: string) => {
  try {
    const response = await fetch(API_ROUTES.SOCIALCONTENT.REDDIT.GET_BY_QUERY(query), { credentials: "include" });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    return data;
  }
  catch (error) {
    console.log("SERVER ERROR: ", error)
    return null;
  }
}

const fetchJson = async (url: string) => {
  try {
    const response = await fetch(url, { credentials: "include" });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.message || `HTTP error! status: ${response.status}`);
    return data;
  } catch (error) {
    console.log("SERVER ERROR: ", error);
    return null;
  }
};

export const getInstagramPosts = () => fetchJson(API_ROUTES.SOCIALCONTENT.INSTAGRAM.GET_ALL_POST);
export const getFacebookPosts = () => fetchJson(API_ROUTES.SOCIALCONTENT.FACEBOOK.GET_ALL_POST);
export const getFacebookPostsByQuery = (query: string) =>
  fetchJson(API_ROUTES.SOCIALCONTENT.FACEBOOK.GET_BY_QUERY(query));




export const scrapNewPosts = async (data: any) => {
  try {
    let response = await fetch(API_ROUTES.SOCIALCONTENT.FACEBOOK.SCRAPP_NEW_POSTS,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
         body: JSON.stringify(data),
        credentials: "include"
      }
    );
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    response = await response.json();
    return data;
  }
  catch (error) {
    console.log("SERVER ERROR: ", error)
    return null;
  }
}




export const scrapNewInstaPosts = async (data: any) => {
  try {
    let response = await fetch(API_ROUTES.SOCIALCONTENT.INSTAGRAM.SCRAPP_NEW_POSTS,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
         body: JSON.stringify(data),
        credentials: "include"
      }
    );
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    response = await response.json();
    return data;
  }
  catch (error) {
    console.log("SERVER ERROR: ", error)
    return null;
  }
}




export const saveLeadsToDB = async (
  posts: SocialPost[],
  source: SourceType,
): Promise<{ saved: number; duplicates: number } | null> => {
  const leads = posts.map(p => toLeadPayload(p, source))
  try {
    let response = await fetch(API_ROUTES.SOCIALCONTENT.MINEDLEAD.SAVE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leads }),
      credentials: 'include',
    })
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
    const data = await response.json()
    return data          // expects { saved: number, duplicates: number }
  } catch (error) {
    console.log('SERVER ERROR: ', error)
    return null
  }
}

export const getMinedLead = async () => {
  try {
    const response = await fetch(API_ROUTES.SOCIALCONTENT.MINEDLEAD.GET, { credentials: "include" });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    return data;
  }
  catch (error) {
    console.log("SERVER ERROR: ", error)
    return null;
  }
}

export const getFilteredMinedLead = async (query: string) => {
  try {
    const response = await fetch(API_ROUTES.SOCIALCONTENT.MINEDLEAD.GET_BY_QUERY(query), { credentials: "include" });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    return data;
  }
  catch (error) {
    console.log("SERVER ERROR: ", error)
    return null;
  }
}

export const convertMinedLead = async (
  leads: any
) => {

  try {
    let response = await fetch(API_ROUTES.SOCIALCONTENT.MINEDLEAD.CONVERT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(leads),
      credentials: 'include',
    })
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
    const data = await response.json()
    return data          // expects { saved: number, duplicates: number }
  } catch (error) {
    console.log('SERVER ERROR: ', error)
    return null
  }
}



/* ═══════════════════════════════════════════════
   LINKEDIN (profiles or posts, depending on the actor in Apify config)
═══════════════════════════════════════════════ */

// backend returns `items`; the workspace reads `posts`, so map it here
const withPosts = async (req: Promise<any>) => {
  const d = await req;
  return d ? { ...d, posts: d.items ?? d.posts ?? [] } : null;
};

export const getLinkedinContent = () =>
  withPosts(fetchJson(API_ROUTES.SOCIALCONTENT.LINKEDIN.GET_ALL_CONTENT));

export const getLinkedinContentByQuery = (query: string) =>
  withPosts(fetchJson(API_ROUTES.SOCIALCONTENT.LINKEDIN.GET_BY_QUERY(query)));

export const scrapNewLinkedinContent = async (data: any) => {
  try {
    const response = await fetch(API_ROUTES.SOCIALCONTENT.LINKEDIN.SCRAPE_NEW_CONTENT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include",
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.message || `HTTP error! status: ${response.status}`);
    return result;
  } catch (error) {
    console.log("SERVER ERROR: ", error);
    return null;
  }
};