export interface LocalSocketLike {
  readyState: number;
  send: (rawData: string) => void;
}

export interface RoomStoreInstance {
  handleMessage: (socket: LocalSocketLike, rawData: string | Buffer) => void;
  detachSocket: (socket: LocalSocketLike) => void;
  getRoomCount: () => number;
}

export declare function createRoomStore(): RoomStoreInstance;
