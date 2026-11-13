'use client';

import { createContext } from 'react';

/** true khi component đang nằm trong AppShell (ẩn Navbar cũ để tránh trùng thanh điều hướng). */
export const InShellContext = createContext(false);
