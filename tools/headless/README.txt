Headless tests (no browser): they load the REAL game.js with stubbed DOM / canvas / audio and step the physics.
Run from anywhere:  node tools/headless/t_all.js   (every level, bot + render)
                    node tools/headless/t_door.js  (time doors / echo gates block, then open)
                    node tools/headless/t_boss.js  (echo puzzle, 3 bosses x normal/hard, scripted full fights to victory)
                    node tools/headless/t_pit.js   (boss floor collapse kills)
They cannot judge difficulty or visuals - only that rules work and nothing throws.
