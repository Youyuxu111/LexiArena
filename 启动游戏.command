#!/bin/bash
cd "$(dirname "$0")"
echo ""
echo "  Starting Liu Ji You Yue ..."
echo "  Browser will open at http://localhost:3000"
echo "  Press Ctrl+C to stop."
echo ""
( sleep 2; open http://localhost:3000 2>/dev/null || xdg-open http://localhost:3000 2>/dev/null ) &
node server.js
echo ""
echo "  Server stopped."
