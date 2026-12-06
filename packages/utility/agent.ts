import {
  NewApplicant,
  Opportunity,
  Project,
  User as UserType,
  Idea,
  Like,
  Save,
  Notification,
  DlTalCommUser,
  TalCommUser,
  Image,
  Interest,
  Skill,
} from '@devlaunchers/models';
import { Comment } from '@devlaunchers/models/comment';
import axios, { AxiosError, AxiosResponse } from 'axios';

axios.defaults.baseURL = process.env.NEXT_PUBLIC_API_URL;
// In case of cross-site Access-Control requests should be made using credentials
axios.defaults.withCredentials = true;

/**
 * Configure the request headers with Authorization Header using the authentication token
 */

// axios.interceptors.request.use((config) => {
//   const token = localStorage.getItem('token'); // Retrieve the token from localStorage
//   console.log(token);
//   if (token && config.headers) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

axios.interceptors.response.use(
  async (response) => {
    if (process.env.NODE_ENV === 'development') {
      // execute codes for dev environment
    }
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      const { data, status } = error.response;
      switch (status) {
        case 400:
          // Handle Clients Errors
          break;
        case 401:
          // Handle Authentication Errors
          break;
        case 403:
          // Handle Authorization Errors
          break;
        case 404:
          // Handle Not Found Errors
          break;
        case 500:
          // Handle Server Errors
          break;

        default:
          console.error(`agents.ts ${error}`);
      }
      return data;
    }
    return Promise.reject(error.response);
  }
);

function createFormData(item: any) {
  let formData = new FormData();
  for (const key in item) {
    formData.append(key, item[key]);
  }
  return formData;
}

const responseBody = (response: AxiosResponse) =>
  response?.data?.data ? response.data.data : response;

const errorBody = (error: AxiosError) => (error ? error : null);

const requests = {
  get: <T>(url: string, params?: any) =>
    axios.get<T>(url, { params }).then(responseBody).catch(errorBody),
  post: <T>(url: string, body: {}) =>
    axios.post<T>(url, { data: body }).then(responseBody),
  put: <T>(url: string, body: {}) => axios.put<T>(url, body).then(responseBody),
  patch: <T>(url: string, body: {}) =>
    axios.patch<T>(url, body).then(responseBody),
  delete: <T>(url: string, body?: {}) =>
    axios.delete<T>(url, { data: body }).then(responseBody),
  postForm: <T>(url: string, data: FormData) =>
    axios
      .post<T>(url, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(responseBody),
  putForm: (url: string, data: FormData) =>
    axios
      .put(url, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(responseBody),
};

const Applicant = {
  get: (filter?: string) => {
    const url = filter ? `applicants?${filter}` : 'applicants';
    return requests.get<NewApplicant[]>(url);
  },
  post: (data: NewApplicant) => requests.post<NewApplicant>('applicants', data),
};

const Projects = {
  list: (params?: URLSearchParams) =>
    requests.get<Project[]>(
      '/projects',
      new URLSearchParams('_publicationState=live&populate=opportunities')
    ),
  get: (slug: string, params?: URLSearchParams) => {
    return requests.get<Project>(
      `projects/${slug}`,
      new URLSearchParams('_publicationState=live&populate=*')
    );
  },
};
const Opportunities = {
  list: async (params?: URLSearchParams) =>
    requests.get<Opportunity[]>(
      '/opportunities',
      new URLSearchParams(
        '_publicationState=live&populate=projects&populate=interests'
      )
    ),
  get: (slug: string, params?: URLSearchParams) =>
    requests.get(
      `opportunities/${slug}`,
      new URLSearchParams(
        '_publicationState=live&populate[projects]=*&populate[interests]=*&populate[expectations]=*'
      )
    ),
  getById: (
    oppId: string //, params?: URLSearchParams
  ) =>
    requests.get<Opportunity[]>(
      `opportunities/${oppId}`,
      new URLSearchParams('_publicationState=live&populate=projects')
    ),
  post: (body: {}) => requests.post<Opportunity>('/opportunities/', body),
  put: (id: string, body: {}) =>
    requests.put<Opportunity>(`/opportunities/${id}`, body),
};

const Ideas = {
  get: (params?: URLSearchParams) => requests.get<Idea[]>('idea-cards', params),
  getIdea: (id: string, params?: URLSearchParams) =>
    requests.get<Idea>(`/idea-cards/${id}`, params),
  post: (body: {}) => requests.post<Idea>('/idea-cards/', body),
  put: (id: string, body: {}) => requests.put<Idea>(`/idea-cards/${id}`, body),
  findByName: (name: string) => {
    return requests.get('idea-cards?filters[ideaName][$eqi]=' + name);
  },
};

const User = {
  get: () => requests.get<UserType>('users'),
  put: (userId: string | number, body: Partial<UserType> | any) =>
    requests.put(`/users/${userId}`, body),
  patch: (userId: string | number, body: Partial<UserType> | any) =>
    requests.patch(`/users/${userId}`, body),
};

const Comments = {
  put: (id: string | number, body: {}) =>
    requests.put<Comment>(`comments/${id}`, body),
  post: (body: Comment) => requests.post<Comment>('comments', body),
  delete: (id: string | number) => requests.delete<any>(`comments/${id}`),
};

const Likes = {
  get: (params?: URLSearchParams) => requests.get<Like[]>('/likes/', params),
  put: (id: string, body: {}) => requests.put<Like>(id, body),
  post: (body: {}) => requests.post<Like>('/likes/', body),
  delete: (id: number) => requests.delete<Like>('/likes/' + id.toString()),
};

const Notifications = {
  get: () => requests.get<Notification[]>('/notifications?populate=deep'),
  /** Newest notifications first, so new ones are never cut off by pagination */
  getRecent: (pageSize = 25) =>
    requests.get<Notification[]>(
      `/notifications?populate=deep&sort=createdDateTime:desc&pagination[pageSize]=${pageSize}`
    ),
  markRead: (id: number) =>
    requests.put<Notification>(`/notifications/${id}`, {
      data: { readDateTime: new Date().toISOString() },
    }),
};

const Saves = {
  post: (body: {}) => requests.post<Save>('/saves/', body),
};

const Profiles = {
  get: (id: string) => requests.get(`/profiles/${id}`),
  post: (body: {}) => requests.post('/profiles/', body),
  put: (id: string, body: {}) => requests.put(`/profiles/${id}`, body),
};

const Talcommuser = {
  get: () => requests.get<DlTalCommUser[]>('/dl-tal-communities'),
  post: (body: {
    data: { name: string; emailID: string; skills: string; roles: string };
  }) => requests.post('/dl-tal-communities', body),
};

const GoogledriveFile = {
  post: async (data: FormData) => {
    return await requests.postForm<FormData>(`/googledrive/`, data);
  },
  delete: async (id: string) => {
    const encodedId = encodeURIComponent(id);
    return await requests.delete(`/googledrive/${encodedId}`);
  },
};

const DlTalcommuser = {
  get: () => requests.get<TalCommUser>('/dl-tal-communities'),
  post: (body: {
    data: { name: string; emailID: string; skills: string; roles: string };
  }) => requests.post('/dl-tal-communities', body.data),
};

const Images = {
  get: (keyword: string, params?: URLSearchParams) =>
    requests.get<Image[]>(
      `/images/keyword/${keyword}`,
      new URLSearchParams(params)
    ),
};

const Interests = {
  get: () =>
    requests.get<Interest[]>(
      '/interests?filters[category][$eq]=Interest&populate=*'
    ),
};

const Skills = {
  get: () =>
    requests.get<Skill[]>('/interests?filters[category][$eq]=Skill&populate=*'),
};

const agent = {
  Opportunities,
  Projects,
  Applicant,
  User,
  Comments,
  Ideas,
  Likes,
  Saves,
  Notifications,
  Profiles,
  requests,
  Talcommuser,
  GoogledriveFile,
  DlTalcommuser,
  Images,
  Interests,
  Skills,
};

export default agent;
