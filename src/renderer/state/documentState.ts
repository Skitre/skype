import type { OpenDocument } from "../../shared/types";

export type DocumentState = {
  current: OpenDocument | null;
  conflict: {
    diskContent: string;
    mtimeMs?: number;
    size?: number;
  } | null;
};

export type DocumentAction =
  | { type: "opened"; document: OpenDocument }
  | { type: "edited"; content: string }
  | { type: "saveStarted" }
  | { type: "saveSucceeded"; mtimeMs: number; size: number }
  | { type: "saveFailed"; message: string }
  | { type: "saveConflicted"; diskContent: string; mtimeMs?: number; size?: number }
  | { type: "deletedExternally"; message: string }
  | { type: "closed" };

export function createInitialDocumentState(): DocumentState {
  return {
    current: null,
    conflict: null
  };
}

export function documentReducer(state: DocumentState, action: DocumentAction): DocumentState {
  switch (action.type) {
    case "opened":
      return {
        current: action.document,
        conflict: null
      };

    case "edited":
      if (!state.current) {
        return state;
      }
      return {
        ...state,
        current: {
          ...state.current,
          content: action.content,
          status: "dirty",
          dirty: true,
          lastError: undefined
        }
      };

    case "saveStarted":
      if (!state.current) {
        return state;
      }
      return {
        ...state,
        current: {
          ...state.current,
          status: "saving"
        }
      };

    case "saveSucceeded":
      if (!state.current) {
        return state;
      }
      return {
        current: {
          ...state.current,
          status: "loaded",
          dirty: false,
          mtimeMs: action.mtimeMs,
          size: action.size,
          lastError: undefined
        },
        conflict: null
      };

    case "saveFailed":
      if (!state.current) {
        return state;
      }
      return {
        ...state,
        current: {
          ...state.current,
          status: "saveFailed",
          dirty: true,
          lastError: action.message
        }
      };

    case "saveConflicted":
      if (!state.current) {
        return state;
      }
      return {
        current: {
          ...state.current,
          status: "conflicted",
          dirty: true,
          mtimeMs: action.mtimeMs ?? state.current.mtimeMs,
          size: action.size ?? state.current.size
        },
        conflict: {
          diskContent: action.diskContent,
          mtimeMs: action.mtimeMs,
          size: action.size
        }
      };

    case "deletedExternally":
      if (!state.current) {
        return state;
      }
      return {
        ...state,
        current: {
          ...state.current,
          status: "deletedExternally",
          dirty: true,
          lastError: action.message
        }
      };

    case "closed":
      return createInitialDocumentState();
  }
}
