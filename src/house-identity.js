// Finishes tied to confirmed house identities, without changing footprints or openings.
export const HOUSE_IDENTITY={
 922955:{address:'Casa la Cal 5',trim:0xd2bea0,wood:0x78513e,depth:.18,planks:.13,source:'user photos 04/05/06; wide LEFT door'},
 917936:{address:'Casa la Cal 7',trim:0xbeb69e,wood:0x526862,depth:.14,planks:.12,source:'user photo 06 and correction locating the gate'},
 922947:{address:'Revilla 23',trim:0xb29e82,wood:0x6d5c43,depth:.16,planks:.15,source:'user photo 09, original opening layout retained'}
};
export function identityFor(id){return HOUSE_IDENTITY[id]||{trim:0xbca98b,wood:0x70604b,depth:.14,planks:.14};}
