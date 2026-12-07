/** 知乎开放平台返回的常见包裹结构。 */
export interface ZhihuEnvelope<T> {
  Code?: number;
  Message?: string;
  Data?: T;
  code?: number;
  message?: string;
  data?: T;
}

export interface HotItem {
  Title: string;
  Url: string;
  ThumbnailUrl: string;
  Summary: string;
}

export interface HotListData {
  Total: number;
  Items: HotItem[];
}

export interface Paging {
  IsEnd?: boolean;
  NextOffset?: string | number | null;
}

export interface ContentItem {
  ContentType: string;
  Url: string;
  CreatedAt: number;
  LikeCount: number;
  CommentCount: number;
  FavoriteCount: number;
  Title: string;
  Summary: string;
}

export interface ContentData {
  Items: ContentItem[];
  Paging?: Paging;
}

export interface FolloweeItem {
  Fullname: string;
  UrlToken: string;
  Url: string;
  AvatarUrl: string;
  Headline: string;
  Gender: number;
  FollowerCount: number;
}

export interface FolloweeData {
  Items: FolloweeItem[];
  Paging?: Paging;
}

export interface ZhihuProfile {
  name: string | null;
  avatarUrl: string | null;
  headline: string | null;
  url: string | null;
}

export interface SessionData {
  token: string;
  expiresAt: number | null;
  profile: ZhihuProfile | null;
  stateVerified: boolean;
}

export interface PageResult<T> {
  items: T[];
  paging: Paging | null;
}

export interface PublicConfigStatus {
  oauth: boolean;
  accessSecret: boolean;
  redirectUri: boolean;
  callbackIsPublic: boolean;
  appId: string;
  effectiveRedirectUri: string;
}

export interface MeResponseData {
  ok: boolean;
  authorized: boolean;
  profile: ZhihuProfile | null;
  expiresAt: number | null;
  stateVerified: boolean | null;
  config: PublicConfigStatus;
}
