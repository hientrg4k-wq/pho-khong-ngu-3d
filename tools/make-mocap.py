"""Retarget DeepMimic motion samples to the game's procedural skeleton.

python3 tools/make-mocap.py [directory with the five humanoid3d_*.txt files and LICENSE]
Requires NumPy and SciPy. Without a directory, read the pinned MIT project revision.
Game loads only the resulting samples and has no network dependency on DeepMimic.
"""
import json
import sys
from pathlib import Path
from urllib.request import urlopen
import numpy as np
from scipy.spatial.transform import Rotation

REV = '1f915c52fcd4b95b5f5f15b759ae91bd81e9a801'
BASE = 'https://raw.githubusercontent.com/xbpeng/DeepMimic/' + REV + '/'
OUT = Path(__file__).resolve().parents[1] / 'src/3w1-mocap.js'


def read(path):
    if len(sys.argv) > 1:
        return (Path(sys.argv[1]) / Path(path).name).read_text()
    with urlopen(BASE + path, timeout=30) as stream:
        return stream.read().decode()


def frames(name):
    raw = read('data/motions/humanoid3d_' + name + '.txt')
    a = np.asarray(json.loads(raw)['Frames'])
    assert a.shape[1] == 44 and a[-1, 0] == 0 and np.isfinite(a).all()

    def quat(i):
        return Rotation.from_quat(a[:, [i+1, i+2, i+3, i]])

    def hinge(i):
        return Rotation.from_euler('z', a[:, i:i+1])

    root = quat(4)
    chest = root * quat(8)

    # Source +x forward, y up and z right. The game uses z, y and -x respectively.
    # Reconstruct joint positions from the link lengths in data/characters/humanoid3d.txt.
    def ankle(i, side):
        thigh = root * quat(i)
        shin = thigh * hinge(i+4)
        return (root.apply([0, 0, side*0.084887]) + thigh.apply([0, -0.421546, 0])
                + shin.apply([0, -0.409870, 0]))

    def arm(i, side):
        shoulder = chest * quat(i)
        upper = shoulder.apply([0, -1, 0])
        fore = (shoulder * hinge(i+4)).apply([0, -1, 0])
        return np.c_[np.arctan2(upper[:, 0], -upper[:, 1]), a[:, i+4],
                     upper[:, 2]*side, -fore[:, 2]*side]

    return (a, root.as_euler('yxz'), chest.as_euler('yxz'),
            ankle(30, -1), ankle(16, 1), arm(39, -1), arm(25, 1))


def gait(name, heel):
    a, pelvis, chest, left, right, arm_l, arm_r = frames(name)
    # Remove drift, preserving the recorded asymmetry of the two steps.
    def center(x):
        return x - np.mean(x[:-1])

    def lift(x):
        y = x[:, 1] + a[:, 2]
        return np.maximum(0, y - np.quantile(y[:-1], 0.15))

    tracks = np.c_[center(pelvis[:, 0]), center(pelvis[:, 1]), center(chest[:, 0]),
                   center(chest[:, 1]), -center(chest[:, 2]), -center(a[:, 3]),
                   center(a[:, 2]), arm_l, arm_r, lift(left), lift(right)]
    # Heel contact is phase zero of the existing foot solver. Drop the repeated
    # final key and filter marker jitter with a periodic three-tap low-pass.
    x = np.roll(tracks[:-1], -heel, axis=0)
    return (np.roll(x, 1, axis=0) + 2*x + np.roll(x, -1, axis=0))/4


def strike(name, indices):
    a, _, chest, _, foot, _, arm = frames(name)
    # The source holds its punch. Skip the hold and let the game choose how
    # quickly a strike lands. Column 8 is the instant the hit is resolved.
    def normalize(x):
        y = x[indices]
        low = y[0] + (y[-1]-y[0])*np.arange(len(y))/(len(y)-1)
        return np.clip((y-low)/(y[8]-low[8]), -0.3, 1.15)

    if name == 'punch':
        return np.c_[normalize(arm[:, 1]), normalize(chest[:, 0]), normalize(chest[:, 2])]
    return np.c_[normalize(foot[:, 0]), normalize(foot[:, 1]), normalize(a[:, 2])]


if __name__ == '__main__':
    tables = {
        'walk': gait('walk', 17), 'jog': gait('jog', 12), 'run': gait('run', 10),
        'punch': strike('punch', [13,15,17,19,21,23,25,27,29,44,46,48,50,52,54,56,58,60,61,62,63]),
        'kick': strike('kick', [7,9,11,13,15,17,19,20,22,23,24,25,26,27,28,29,30,31,32,34,36])
    }
    terms = read('LICENSE').strip()
    assert 'MIT License' in terms and 'Copyright (c) 2018 Xue Bin Peng' in terms
    lines = ['/* Generated with tools/make-mocap.py from DeepMimic motion capture.',
             '   https://github.com/xbpeng/DeepMimic/tree/' + REV + '/data/motions',
             '   humanoid3d_walk, jog, run, punch and kick. Adapted to the local rig.', '',
             terms, '*/', 'const BEN_CAPTURE = {']
    for name, table in tables.items():
        assert np.isfinite(table).all()
        lines.append('  ' + name + ': new Int16Array([')
        for row in np.rint(table*1000).astype(int):
            lines.append('    ' + ','.join(map(str, row)) + ',')
        lines.append('  ]),')
    lines.append('};')
    OUT.write_text('\n'.join(lines) + '\n')
