"use client";

interface UseMyLocationButtonProps {
  onClick: () => void;
  status: "idle" | "loading" | "success" | "error";
}

export default function UseMyLocationButton({
  onClick,
  status,
}: UseMyLocationButtonProps) {
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={status === "loading"}
        className="rounded-xl border border-forest px-4 py-2 text-sm font-medium text-forest transition hover:bg-forest hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === "loading"
          ? "Finding your location..."
          : status === "success"
            ? "Location detected"
            : "Use my location"}
      </button>

      {status === "error" && (
        <p className="mt-2 text-sm text-red-600">
          Unable to detect your location. Please check your browser permissions.
        </p>
      )}
    </div>
  );
}