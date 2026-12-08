"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, CircleUserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";

const AVATAR_STORAGE_KEY = "ams-navbar-avatar";
const AVATAR_CHANGE_EVENT = "ams-navbar-avatar-change";
const MAX_AVATAR_FILE_SIZE = 5 * 1024 * 1024;
const MAX_AVATAR_DIMENSION = 512;

function getStoredAvatar(): string | null {
  try {
    return window.localStorage.getItem(AVATAR_STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribeToAvatarChanges(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AVATAR_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AVATAR_CHANGE_EVENT, onChange);
  };
}

function getServerAvatar() {
  return null;
}

function resizeAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Unable to read the selected image."));
    reader.onload = () => {
      const image = new window.Image();
      image.onerror = () => reject(new Error("Unable to load the selected image."));
      image.onload = () => {
        const scale = Math.min(
          1,
          MAX_AVATAR_DIMENSION / Math.max(image.width, image.height)
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Unable to process the selected image."));
          return;
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface NavbarProps {
  avatarUrl?: string;
}

export default function Navbar({ avatarUrl }: NavbarProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState(false);
  const [temporaryAvatarUrl, setTemporaryAvatarUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState("");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const savedAvatarUrl = useSyncExternalStore(
    subscribeToAvatarChanges,
    getStoredAvatar,
    getServerAvatar
  );
  const displayedAvatarUrl =
    temporaryAvatarUrl || savedAvatarUrl || avatarUrl;

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarError("Choose an image file.");
      return;
    }

    if (file.size > MAX_AVATAR_FILE_SIZE) {
      setAvatarError("Choose an image smaller than 5 MB.");
      return;
    }

    try {
      const resizedAvatar = await resizeAvatar(file);
      setTemporaryAvatarUrl(resizedAvatar);
      setAvatarError("");
      try {
        window.localStorage.setItem(AVATAR_STORAGE_KEY, resizedAvatar);
        window.dispatchEvent(new Event(AVATAR_CHANGE_EVENT));
      } catch {
        setAvatarError("Photo updated, but could not be saved for future visits.");
      }
    } catch (error) {
      setAvatarError(
        error instanceof Error ? error.message : "Unable to update the photo."
      );
    }
  }

  function logout() {
    setMenuOpen(false);
    router.push("/login");
  }

  return (
    <header className="h-[68px] bg-[#7d1416] text-white flex items-center px-2.5 border-b border-[#6f1012] shadow-sm">
      <div className="flex items-center min-w-[310px] max-lg:min-w-[220px] max-sm:min-w-[64px]">
        <div className="relative h-[54px] w-[54px] shrink-0 mr-2">
          <Image
            src="/images/logo (1).png"
            alt="Ceylon Electricity Board"
            fill
            sizes="54px"
            className="object-contain"
            priority
          />
        </div>
        <div className="flex flex-col text-[11px] font-bold leading-[1.08] max-lg:hidden">
          <span className="text-[12px]">ලංකා විදුලිබල මණ්ඩලය</span>
          <span className="text-[11px]">இலங்கை மின்சார சபை</span>
          <span className="mt-1 text-[9px] tracking-wide">CEYLON ELECTRICITY BOARD</span>
        </div>
      </div>

      <h2 className="flex-1 mx-5 text-[21px] font-semibold text-[#fff000] max-md:text-[17px] max-md:mx-1 max-sm:text-[14px]">
        Attendance Management System
      </h2>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-[54px] items-center gap-2 text-white"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Open user menu"
        >
          <span className="relative grid h-14 w-14 place-items-center overflow-hidden rounded-full border-2 border-white/85 bg-[#e8e8e8] max-sm:h-12 max-sm:w-12">
            {displayedAvatarUrl ? (
              <Image
                src={displayedAvatarUrl}
                alt=""
                fill
                sizes="56px"
                unoptimized
                className="rounded-full object-cover"
              />
            ) : (
              <CircleUserRound className="h-[52px] w-[52px] fill-[#bfc6c9] text-white" />
            )}
          </span>
          <span className="text-base max-md:hidden">Hi | User</span>
          <ChevronDown size={14} />
        </button>

        {menuOpen && (
          <div
            role="menu"
<<<<<<< HEAD
            className="absolute right-12 top-[58px] z-20 w-56 rounded border border-gray-200 bg-white py-1 text-gray-900 shadow-lg"
=======
            className="absolute right-0 top-[58px] z-20 w-48 rounded border border-gray-200 bg-white py-1 text-gray-800 shadow-lg"
>>>>>>> 54cea05d9ac4b0367a6a58cd5d8ce156b352dad9
          >
            <Link
              href="/dashboard/change-password"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-7 py-1.5 text-left text-lg hover:bg-gray-50"
            >
              Change password
            </Link>
            <Link
              href="/dashboard/edit-profile"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-7 py-1.5 text-left text-lg hover:bg-gray-50"
            >
              Edit my profile
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setIsPhotoViewerOpen(true);
              }}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
            >
              View photo
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => avatarInputRef.current?.click()}
              className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
            >
              Change photo
            </button>
            {avatarError && (
              <p role="status" className="px-4 py-2 text-xs text-red-700">
                {avatarError}
              </p>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={logout}
              className="block w-full px-7 py-1.5 text-left text-lg hover:bg-red-50 hover:text-[#7d1416]"
            >
              Logout
            </button>
          </div>
        )}
      </div>

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarChange}
        className="hidden"
        aria-label="Choose profile photo"
      />

      {isPhotoViewerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsPhotoViewerOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-photo-title"
            className="w-full max-w-sm rounded-lg bg-white p-5 text-gray-800 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="profile-photo-title" className="text-base font-semibold">
                Profile photo
              </h2>
              <button
                type="button"
                onClick={() => setIsPhotoViewerOpen(false)}
                aria-label="Close photo preview"
                className="rounded px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100"
              >
                &times;
              </button>
            </div>

            <div className="relative mx-auto h-64 w-64 max-w-full overflow-hidden rounded-full border border-gray-200 bg-[#e8e8e8]">
              {displayedAvatarUrl ? (
                <Image
                  src={displayedAvatarUrl}
                  alt="Profile photo"
                  fill
                  sizes="256px"
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <CircleUserRound className="h-full w-full fill-[#bfc6c9] text-white" />
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsPhotoViewerOpen(false)}
                className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  avatarInputRef.current?.click();
                  setIsPhotoViewerOpen(false);
                }}
                className="rounded bg-[#7d1416] px-4 py-2 text-sm text-white hover:bg-[#6f1012]"
              >
                Change photo
              </button>
            </div>
          </section>
        </div>
      )}
    </header>
  );
}
