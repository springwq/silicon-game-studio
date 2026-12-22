mergeInto(LibraryManager.library, {
  SkyportState: function(stage,mission,role,music,language,cleared,drag) {
    window.skyportState(stage,mission,role,music,language,cleared,drag);
  },
  SkyportInput: function(x,y,dx,dy) {
    var pad = window.skyportPad;
    HEAPF32[x>>2] = pad.x;
    HEAPF32[y>>2] = pad.y;
    HEAPF32[dx>>2] = pad.dx;
    HEAPF32[dy>>2] = pad.dy;
    var keys = pad.taps | pad.fire | pad.mouse;
    pad.dx = pad.dy = pad.taps = 0;
    return keys;
  }
});
