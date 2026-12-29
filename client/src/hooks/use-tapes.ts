import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import {
  getAccountFindQueryKey,
  getTapesFindAllQueryKey,
  photosAdd,
  photosAddLocal,
  photosMove,
  photosRemove,
  photosRestore,
  photosSetDate,
  photosSetWear,
  songsAdd,
  songsAddLocal,
  songsSavePlaylist,
  tapesCreate,
  tapesRemove,
  tapesRestore,
  tapesUpdate,
  useAccountFind,
  useTapesFindAll,
} from "@/api/generated/endpoints";
import type {
  AccountDto,
  CreateTapeDto,
  PhotoDto,
  PlaylistDto,
  TapeDto,
  UploadPhotoDto,
  UploadSongDto,
} from "@/api/generated/model";
import { ApiError, explain, isLoggedOut } from "@/api/fetcher";
import { updateMusic } from "@/stores/player";
import { notify } from "@/stores/toast";
import {
  dropFiles,
  emptyTrash,
  restoreFiles,
  saveFiles,
  trashFiles,
} from "@/utils/device";
import { makeVersions } from "@/utils/photos";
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

  /** Set when the files are kept here and not on the server. */
  const deviceOf = () => {
    const account = client.getQueryData<AccountDto>(getAccountFindQueryKey());
    return account?.keeper === "Device" ? account.id : undefined;
  };
  /** Files first: a photo on the shelf always has something to show. */
  const keep = async <T>(
    accountId: string,
    versions: Record<string, Blob>,
    draft: boolean,
    tell: (id: string, size: number) => Promise<T>,
  ) => {
    const id = crypto.randomUUID();
    await saveFiles(accountId, id, versions, draft);
    const size = Object.values(versions).reduce((sum, x) => sum + x.size, 0);
    try {
      return await tell(id, size);
    } catch (error) {
      // Without an answer the server may still have written it down
      if (error instanceof ApiError) await dropFiles(accountId, id);
      throw error;
    }
  };
  const trash = async (ids: string[]) => {
    const accountId = deviceOf();
    if (accountId) await trashFiles(accountId, ids);
  };
  const untrash = async (ids: string[]) => {
    const accountId = deviceOf();
    if (accountId) await restoreFiles(accountId, ids);
  };
  const filesOf = ({ photos, songs }: TapeDto) =>
    [...photos, ...songs].map((item) => item.id);

  return {
    async createTape(label: CreateTapeDto) {
      const tape = await tapesCreate(label);
      replace(tape);
      return tape;
    },
    async updateTape(id: string, label: CreateTapeDto) {
      replace(await tapesUpdate(id, label));
    },
    removeTape(removed: TapeDto) {
      const { id } = removed;
      edit((tapes) => tapes.filter((tape) => tape.id !== id));
      send(async () => {
        await tapesRemove(id);
        await trash(filesOf(removed));
      });
    },
    restoreTape(tape: TapeDto) {
      replace(tape);
      send(async () => {
        await tapesRestore(tape.id);
        await untrash(filesOf(tape));
      });
    },
    async addPhoto(tapeId: string, data: UploadPhotoDto) {
      const accountId = deviceOf();
      const { original, styled, look, wear } = data;
      const photo = accountId
        ? await keep(
            accountId,
            await makeVersions(original, styled),
            false,
            (id, size) =>
              photosAddLocal(tapeId, {
                id,
                look,
                wear,
                size,
                type: original.type,
              }),
          )
        : await photosAdd(tapeId, data);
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
    /** Nothing gives it the date of its tape again. */
    async datePhoto(id: string, date: string | null) {
      await photosSetDate(id, { date });
      edit((tapes) =>
        tapes.map((tape) => ({
          ...tape,
          photos: tape.photos.map((photo) =>
            photo.id === id ? { ...photo, date } : photo,
          ),
        })),
      );
    },
    wearPhoto(id: string, wear: number) {
      edit((tapes) =>
        tapes.map((tape) => ({
          ...tape,
          photos: tape.photos.map((photo) =>
            photo.id === id ? { ...photo, wear } : photo,
          ),
        })),
      );
      send(() => photosSetWear(id, { wear }));
    },
    removePhoto(id: string) {
      edit((tapes) =>
        tapes.map((tape) => ({
          ...tape,
          photos: tape.photos.filter((photo) => photo.id !== id),
        })),
      );
      send(async () => {
        await photosRemove(id);
        await trash([id]);
      });
    },
    restorePhoto(photo: PhotoDto, tapeId: string, position: number) {
      edit((tapes) =>
        tapes.map((tape) =>
          tape.id === tapeId
            ? { ...tape, photos: tape.photos.toSpliced(position, 0, photo) }
            : tape,
        ),
      );
      send(async () => {
        await photosRestore(photo.id);
        await untrash([photo.id]);
      });
    },
    /** It is a draft until the playlist is saved. */
    addSong(tapeId: string, song: UploadSongDto) {
      const accountId = deviceOf();
      if (!accountId) return songsAdd(tapeId, song);
      const { file, name, duration, peaks } = song;
      return keep(accountId, { song: file }, true, (id, size) =>
        songsAddLocal(tapeId, {
          id,
          size,
          name,
          duration,
          peaks: JSON.parse(peaks) as number[],
          type: file.type,
        }),
      );
    },
    async savePlaylist(before: TapeDto, playlist: PlaylistDto) {
      const tape = await songsSavePlaylist(before.id, playlist);
      const ids = playlist.songs.map((song) => song.id);
      await untrash(ids);
      await trash(
        before.songs.map(({ id }) => id).filter((id) => !ids.includes(id)),
      );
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
  const { data: account } = useAccountFind();
  const deviceId = account?.keeper === "Device" ? account.id : undefined;
  useEffect(() => {
    // Not important enough to bother anybody: the next visit tries again
    if (deviceId) emptyTrash(deviceId).catch(() => {});
  }, [deviceId]);
  // Without data there is nothing to show: the nearest error page takes over
  if (error && !tapes && !isLoggedOut(error)) throw error;
  return { tapes, ...actions };
}
