import { AsyncLocalStorage } from 'async_hooks';

export interface RequestContext {
  userId?: string;
  workspaceId?: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function getRequestContext(): RequestContext | undefined {
  return requestContext.getStore();
}

export function setRequestContext(context: RequestContext): void {
  const store = requestContext.getStore();
  if (store) {
    Object.assign(store, context);
  }
}
