import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { ref, remove } from "firebase/database";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const DeleteButton = ({
  collectionName,
  itemId,
  itemName = "this item",
  warningText = "",
  onBeforeDelete,
  onSuccess,
  variant = "icon",
}) => {
  const { currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async (e) => {
    e.stopPropagation();
    if (!currentUser?.uid || !collectionName || !itemId || isDeleting) return;

    try {
      setIsDeleting(true);

      if (onBeforeDelete) {
        await onBeforeDelete();
      }

      const itemRef = ref(
        db,
        `users/${currentUser.uid}/${collectionName}/${String(itemId)}`
      );
      await remove(itemRef);

      setIsOpen(false);
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(`Failed to delete from ${collectionName}:`, err);
      alert("Delete failed. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };
  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          title={`Delete ${itemName}`}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
        >
          <Trash2 size={16} />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-2 border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-medium transition cursor-pointer"
        >
          <Trash2 size={16} />
          Delete
        </button>
      )}

      {isOpen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (!isDeleting) setIsOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl border border-gray-200 text-left"
          >
            <h3 className="text-base font-semibold text-gray-900">
              Delete {itemName}?
            </h3>
            <p className="text-sm text-gray-600 mt-2">
              This action cannot be undone.{" "}
              {warningText && (
                <span className="block mt-1 font-medium text-amber-700">
                  {warningText}
                </span>
              )}
            </p>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DeleteButton;
