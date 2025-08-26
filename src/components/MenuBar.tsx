'use client';

import React, { useState } from 'react';

interface MenuBarProps {
  onNewDocument?: () => void;
  onOpenDocument?: () => void;
  onSaveDocument?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onSelectAll?: () => void;
  onFind?: () => void;
  onReplace?: () => void;
  onPreferences?: () => void;
  onAbout?: () => void;
}

export default function MenuBar({
  onNewDocument,
  onOpenDocument,
  onSaveDocument,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onSelectAll,
  onFind,
  onReplace,
  onPreferences,
  onAbout,
}: MenuBarProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const handleMenuClick = (menuName: string) => {
    setActiveMenu(activeMenu === menuName ? null : menuName);
  };

  const handleMenuItemClick = (action: () => void | undefined) => {
    if (action) {
      action();
    }
    setActiveMenu(null);
  };

  return (
    <div className="bg-gray-50 border-b border-gray-200 px-4 py-1 relative">
      <div className="flex items-center space-x-6">
        {/* File Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick('file')}
            className={`px-3 py-1 text-sm font-medium rounded hover:bg-gray-100 ${
              activeMenu === 'file' ? 'bg-gray-100' : ''
            }`}
          >
            File
          </button>
          {activeMenu === 'file' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
              <div className="py-1">
                <button
                  onClick={() => handleMenuItemClick(onNewDocument)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  New Document
                  <span className="text-xs text-gray-400">Ctrl+N</span>
                </button>
                <button
                  onClick={() => handleMenuItemClick(onOpenDocument)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Open...
                  <span className="text-xs text-gray-400">Ctrl+O</span>
                </button>
                <div className="border-t border-gray-100 my-1"></div>
                <button
                  onClick={() => handleMenuItemClick(onSaveDocument)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Save
                  <span className="text-xs text-gray-400">Ctrl+S</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Edit Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick('edit')}
            className={`px-3 py-1 text-sm font-medium rounded hover:bg-gray-100 ${
              activeMenu === 'edit' ? 'bg-gray-100' : ''
            }`}
          >
            Edit
          </button>
          {activeMenu === 'edit' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
              <div className="py-1">
                <button
                  onClick={() => handleMenuItemClick(onUndo)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Undo
                  <span className="text-xs text-gray-400">Ctrl+Z</span>
                </button>
                <button
                  onClick={() => handleMenuItemClick(onRedo)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Redo
                  <span className="text-xs text-gray-400">Ctrl+Y</span>
                </button>
                <div className="border-t border-gray-100 my-1"></div>
                <button
                  onClick={() => handleMenuItemClick(onCopy)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Copy
                  <span className="text-xs text-gray-400">Ctrl+C</span>
                </button>
                <button
                  onClick={() => handleMenuItemClick(onPaste)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Paste
                  <span className="text-xs text-gray-400">Ctrl+V</span>
                </button>
                <div className="border-t border-gray-100 my-1"></div>
                <button
                  onClick={() => handleMenuItemClick(onSelectAll)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Select All
                  <span className="text-xs text-gray-400">Ctrl+A</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* View Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick('view')}
            className={`px-3 py-1 text-sm font-medium rounded hover:bg-gray-100 ${
              activeMenu === 'view' ? 'bg-gray-100' : ''
            }`}
          >
            View
          </button>
          {activeMenu === 'view' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
              <div className="py-1">
                <button
                  onClick={() => handleMenuItemClick(onFind)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Find
                  <span className="text-xs text-gray-400">Ctrl+F</span>
                </button>
                <button
                  onClick={() => handleMenuItemClick(onReplace)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center justify-between"
                >
                  Find & Replace
                  <span className="text-xs text-gray-400">Ctrl+H</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tools Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick('tools')}
            className={`px-3 py-1 text-sm font-medium rounded hover:bg-gray-100 ${
              activeMenu === 'tools' ? 'bg-gray-100' : ''
            }`}
          >
            Tools
          </button>
          {activeMenu === 'tools' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
              <div className="py-1">
                <button
                  onClick={() => handleMenuItemClick(onPreferences)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Preferences...
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Help Menu */}
        <div className="relative">
          <button
            onClick={() => handleMenuClick('help')}
            className={`px-3 py-1 text-sm font-medium rounded hover:bg-gray-100 ${
              activeMenu === 'help' ? 'bg-gray-100' : ''
            }`}
          >
            Help
          </button>
          {activeMenu === 'help' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
              <div className="py-1">
                <button
                  onClick={() => handleMenuItemClick(onAbout)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  About PDF Annotation App
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay to close menus when clicking outside */}
      {activeMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setActiveMenu(null)}
        />
      )}
    </div>
  );
}