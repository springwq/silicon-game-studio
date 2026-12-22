mergeInto(LibraryManager.library, {
  SkyportState: function(stage,mission,role,music,language,cleared) {
    window.skyportState(stage,mission,role,music,language,cleared);
  },
  SkyportInput: function(x,y,dx,dy) {
    var pad = window.skyportPad;
    HEAPF32[x>>2] = pad.x;
    HEAPF32[y>>2] = pad.y;
    HEAPF32[dx>>2] = pad.dx;
    HEAPF32[dy>>2] = pad.dy;
    var keys = pad.taps | pad.fire;
    pad.dx = pad.dy = pad.taps = 0;
    return keys;
  }
});
