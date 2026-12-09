export interface SubtitleTrack {
  lang: string;
  name: string;
  isAuto: boolean;
}

export interface VideoInfo {
  id: string;
  title: string;
  duration: number;
  thumbnail: string;
  author: string;
  description?: string;
  viewCount?: number;
  uploadDate?: string;
  formats: VideoFormat[];
  subtitles?: SubtitleTrack[];
}

export interface VideoFormat {
  formatId: string;
  ext: string;
  resolution: string;
  fps?: number;
  filesize?: number;
  formatNote?: string;
  vcodec?: string;
  acodec?: string;
  tbr?: number;
  vbr?: number;
  abr?: number;
}

export interface DownloadRequest {
  url: string;
  formatId?: string;
  audioFormatId?: string;
  format?: string;
  quality?: string;
  container?: string;
  audioFormat?: string;
  startTime?: string;
  endTime?: string;
  subLang?: string;
  embedSubs?: boolean;
  suffix?: string;
}

export interface HistoryItem {
  id: string;
  videoId: string;
  url: string;
  title: string;
  author: string;
  thumbnail: string;
  duration: number;
  format: string;
  quality: string;
  container?: string;
  timestamp: number;
}

export type DownloadJobStatus =
  | "queued"
  | "downloading"
  | "converting"
  | "ready"
  | "error";

export interface DownloadJobProgress {
  jobId: string;
  status: DownloadJobStatus;
  percent: number;
  stage: string;
  speed?: string;
  eta?: string;
  filename?: string;
  sizeBytes?: number;
  downloadUrl?: string;
  error?: string;
}

export interface ErrorResponse {
  error: string;
  details?: string;
}
