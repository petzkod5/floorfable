# A supplier for kitchen cabinets

Issue [#403](https://github.com/petzkod5/floorfable/issues/403) needs a store that sells single kitchen cabinets, and the right to show its prices, its links and copies of its pictures. This is what public pages said on 28 December 2026.

**Not settled.** No supplier's published terms clearly grant all of that. So no store was added to [`sources.json`](./sources.json), and nothing was built.

**Recommendation:** ask [CabinetSelect](https://cabinetselect.com) for written permission. If it refuses or doesn't answer, apply to [The RTA Store](https://www.thertastore.com/partner-with-us)'s affiliate program and read its terms before accepting them.

## What we need

| | Why |
| --- | --- |
| Reading its product pages or a feed, by default every 6 hours | Prices and stock change |
| Showing name, size, price and a link | That is the feature |
| Keeping copies of its pictures | A product is only published with a picture that we stored ourselves, and only from a store with `imageRightsConfirmed` |

"Silent" below means that the page we read says nothing about it. **Silence isn't permission.**

## Stores compared

| Store | Cabinets in our sizes | Can we read it today? | Its terms |
| --- | --- | --- | --- |
| [CabinetSelect](https://cabinetselect.com) | All six types | Name, price, stock and picture, but not the size | [Silent](https://cabinetselect.com/terms-and-conditions/) |
| [Shaker Cabinets](https://shakercabinets.com) | All six types | Yes, but some pages lack a depth or height | [Silent](https://shakercabinets.com/terms) |
| [The RTA Store](https://www.thertastore.com) | All six types | No product markup, so it needs a feed | [Forbidden without permission](https://www.thertastore.com/terms-and-conditions), has an affiliate program |
| [RTA Cabinets Ohio](https://rtacabinetsohio.com) | Wall and corner wall seen, the rest not checked | Yes, on the one page tried | [Forbidden without permission](https://rtacabinetsohio.com/terms-and-conditions/) |
| [Rara RTA Cabinets](https://www.rarartacabinets.com) | Not checked | Not checked | [Even links need permission](https://www.rarartacabinets.com/kitchen-cabinets-terms-of-use/), has an [affiliate program](https://ui.awin.com/merchant-profile/115106) on Awin |
| [Lily Ann Cabinets](https://www.lilyanncabinets.com) | Not checked | Not checked | [Even links need permission](https://www.lilyanncabinets.com/cabinets-terms-of-use) |
| [Cabinets.com](https://www.cabinets.com) | Many sizes, frameless | No product markup on the one page tried | [Even links need permission](https://www.cabinets.com/terms) |
| [CabinetCorp](https://www.cabinetcorp.com/policies/) | Not checked | Not checked | Sells to dealers, who can ask for its pictures by email |
| Amazon | Not checked | Only through its API or feeds | [Copies of pictures forbidden](https://affiliate-program.amazon.com/help/operating/policies) |
| Walmart | Not checked | Only through its affiliate feed | [Feed only, silent on copies of pictures](https://affiliates.walmart.com/terms) |
| IKEA | Not checked | Not checked | [Copies forbidden](https://www.ikea.com/us/en/customer-service/terms-conditions/) |

Home Depot, Lowe's and eBay's developer site refused our requests, and we left them alone. Barker Cabinets and Cabinet DIY disallow their terms in `robots.txt`, so we didn't read them. We found no Shopify store that sells single cabinets.

### What the terms say

All read on 28 December 2026, at the addresses in the table.

- **The RTA Store:** "Any other use, including but not limited to the reproduction, distribution, display or transmission of the content of this site is strictly prohibited, unless authorized by The RTA Store, Inc." Its affiliate program runs on Impact. Its terms can only be seen after applying.
- **RTA Cabinets Ohio:** "You may not use any content from the Site without our express written permission."
- **Rara RTA Cabinets:** "You may not create a link to this website from another website or document without prior written consent". Lily Ann Cabinets and Cabinets.com say nearly the same. We found no terms about pictures for Rara's affiliate program.
- **Amazon:** "You will not store or cache Product Advertising Content consisting of an image, but you may store a link to Product Advertising Content consisting of an image for up to 24 hours."
- **Walmart** (June 2026): forbids to "scrape" or "spider" the site "for content (such as images, logos or text)". Its material may be used "only as provided to you by us, through the Program", and prices have to follow within 24 hours.
- **IKEA:** "Any further copying, reproduction, publication, posting, transmission or distribution of any part of the Services in any way is prohibited."
- **CabinetCorp:** "The use of any images and sales materials in your private label marketing can be released by emailing" them.
- **CabinetSelect** covers orders, samples and returns, and **Shaker Cabinets** covers prices, liability and disputes. Neither says anything about copying, pictures, links or automated reading. Both have a `robots.txt` that allows product pages.

## Why CabinetSelect

We opened ten product pages of one style, Luxor Cinnamon. Each states the price and stock in schema.org markup, and the size in the same three lines:

| Product | Width | Height | Depth | Price |
| --- | --- | --- | --- | --- |
| [Base, B24](https://cabinetselect.com/shop/l06-b24-luxor-cinnamon-24-double-door-base-cabinet/) | 24" | 34 1/2" | 24" | $215.58 |
| [Drawer base, DB24](https://cabinetselect.com/shop/l06-db24-luxor-cinnamon-24-three-drawer-base-cabinet/) | 24" | 34 1/2" | 24" | $275.14 |
| [Corner base, CAR36](https://cabinetselect.com/shop/l06-car36-luxor-cinnamon-36-lazy-susan-corner-base-cabinet/) | 36" | 34 1/2" | 24" | $472.28 |
| [Wall, W2430](https://cabinetselect.com/shop/l06-w2430-luxor-cinnamon-24-double-door-wall-cabinet/) | 24" | 30" | 12" | $165.47 |
| [Corner wall, CW2430](https://cabinetselect.com/shop/l06-cw2430-luxor-cinnamon-24-diagonal-corner-wall-cabinet/) | 24" | 30" | 12" | $241.57 |
| [Tall, UC242490](https://cabinetselect.com/shop/l06-uc242490-luxor-cinnamon-24-single-door-utility-cabinet/) | 24" | 90" | 24" | $714.81 |

By the names in its sitemap, this style has base cabinets from 9 to 48 inches (not 45), drawer bases from 12 to 30 (not 27), corner bases of 33 and 36, and wall cabinets from 9 to 36. Its tall ones are 18 and 24 wide and all 24 deep. So a few of our sizes would have no product.

Against it: we found no affiliate program, so there may be no commission. We know nothing about its service. Some pictures seem to be shared between products, and the cabinets are made by CNC Cabinetry, so the pictures may not be CabinetSelect's to license.

## What the owner has to do

1. Write to CabinetSelect, and ask for a written answer to each of these:
   - May our app read your product pages every 6 hours, or how often instead, one page at a time?
   - May it show names, sizes, prices and stock, with a link to each product?
   - May we store copies of your product pictures on our server, resize them, and show them to our users?
   - Are the pictures yours to license, or do we have to ask CNC Cabinetry?
   - May homes that already use a product keep showing its name and picture after you stop selling it?
   - Do you have a feed or an affiliate program that you'd rather have us use?
2. Say in the letter if Floorfable earns money or will, because a permission can depend on it.
3. Keep the answer, and write its date and its limits in this file. Only then add the store and set `imageRightsConfirmed`.
4. If the answer is no, or none comes, apply to The RTA Store on Impact. **Before accepting,** check its terms for the same points, above all storing pictures.

There is a decision that would make this easier: **offering cabinets without a store picture.** Floorfable draws them itself, so name, price and link might be enough. Then no store has to allow copies, but the publication gate has to change, and a store that forbids links or reading its pages still has to agree.

## What the data showed

These matter for whoever builds it. The first three were tried with the reader in this folder.

- **Everything lands in `cabinet` today,** with the sideboards.
- **CabinetSelect's sizes aren't read,** because they're in a list called `product-feature` that the reader doesn't take for a size.
- **"36 in. W x 24 in. D x 34.5 in. H" gives no size,** because of the period after "in".
- **A corner cabinet's depth isn't its footprint.** Stores list 24 for a 36-inch corner base and 12 for a 24-inch corner wall cabinet, which is the depth of its neighbors. We save the whole square. Compared as they are, no corner cabinet would ever match.
- **No page we opened says whether its depth includes the door,** and every base cabinet we saw is 34.5 inches high. The makers of 35-inch ones are in the [design notes](../../docs/design-notes.md#kitchen-cabinets).
- **CabinetSelect has 33 sitemaps with up to 1,000 products each,** and a run reads 2,000 pages. Start with a few styles, through `productUrlPattern`.
