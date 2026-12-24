import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  getAccountFindQueryKey,
  getTapesFindAllQueryKey,
  photosAdd,
  photosMove,
  photosRemove,
  photosRestore,
  songsSavePlaylist,
  tapesCreate,
  tapesRemove,
  tapesRestore,
  tapesUpdate,
  useTapesFindAll,
} from "@/api/generated/endpoints";
import type {
  CreateTapeDto,
  PhotoDto,
  PlaylistDto,
  TapeDto,
  UploadPhotoDto,
} from "@/api/generated/model";
import { explain, isLoggedOut } from "@/api/fetcher";
import { updateMusic } from "@/stores/player";
import { notify } from "@/stores/toast";
import { movePhoto, newestFirst } from "@/utils/tapes";

const KEY = getTapesFindAllQueryKey();

/** Changes reach the server one after another, so Undo never overtakes. */
let queue = Promise.resolve();
let waiting = 0;

function createActions(client: QueryClient) {
  const edit = (change: (tapes: TapeDto[]) => TapeDto[]) => {
    // An older answer on its way must not bring the old state back
    void client.cancelQueries({ queryKey: KEY });
    client.setQueryData<TapeDto[]>(KEY, (tapes) => tapes && change(tapes));
  };
  const replace = (tape: TapeDto) =>
    edit((tapes) =>
      newestFirst([...tapes.filter((item) => item.id !== tape.id), tape]),
    );
  const refresh = () => {
    void client.invalidateQueries({ queryKey: KEY });
    void client.invalidateQueries({ queryKey: getAccountFindQueryKey() });
  };
  /** For changes that are shown at once and sent in the background. */
  const send = (request: () => Promise<unknown>) => {
    waiting++;
    queue = queue
      .then(request)
      .then(
        () => {},
        (error: unknown) => notify(explain(error)),
      )
      .then(() => {
        if (--waiting === 0) refresh();
      });
  };

  return {
    async createTape(label: CreateTapeDto) {
      const tape = await tapesCreate(label);
      replace(tape);
      return tape;
    },
    async updateTape(id: string, label: CreateTapeDto) {
      replace(await tapesUpdate(id, label));
    },
    removeTape(id: string) {
      edit((tapes) => tapes.filter((tape) => tape.id !== id));
      send(() => tapesRemove(id));
    },
    restoreTape(tape: TapeDto) {
      replace(tape);
      send(() => tapesRestore(tape.id));
    },
    async addPhoto(tapeId: string, data: UploadPhotoDto) {
      const photo = await photosAdd(tapeId, data);
      edit((tapes) =>
        tapes.map((tape) =>
          tape.id === tapeId
            ? { ...tape, photos: [...tape.photos, photo] }
            : tape,
        ),
      );
    },
    movePhoto(id: string, tapeId: string, position: number) {
      edit((tapes) => movePhoto(tapes, id, tapeId, position));
      send(() => photosMove(id, { tapeId, position }));
    },
    removePhoto(id: string) {
      edit((tapes) =>
        tapes.map((tape) => ({
          ...tape,
          photos: tape.photos.filter((photo) => photo.id !== id),
        })),
      );
      send(() => photosRemove(id));
    },
    restorePhoto(photo: PhotoDto, tapeId: string, position: number) {
      edit((tapes) =>
        tapes.map((tape) =>
          tape.id === tapeId
            ? { ...tape, photos: tape.photos.toSpliced(position, 0, photo) }
            : tape,
        ),
      );
      send(() => photosRestore(photo.id));
    },
    async savePlaylist(tapeId: string, playlist: PlaylistDto) {
      const tape = await songsSavePlaylist(tapeId, playlist);
      replace(tape);
      updateMusic(tape);
    },
    refresh,
  };
}

/** The shelf and everything that can be done with it. */
export function useTapes() {
  const client = useQueryClient();
  const actions = useMemo(() => createActions(client), [client]);
  const { data: tapes, error } = useTapesFindAll();
  // Without data there is nothing to show: the nearest error page takes over
  if (error && !tapes && !isLoggedOut(error)) throw error;
  return { tapes, ...actions };
}
