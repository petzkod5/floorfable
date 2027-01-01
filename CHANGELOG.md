# Changelog

## [0.7.0](https://github.com/petzkod5/floorfable/compare/v0.6.0...v0.7.0) (2027-01-01)


### Features

* add herringbone and hexagon backsplashes and edit them on a walk ([#473](https://github.com/petzkod5/floorfable/issues/473)) ([a8a6d85](https://github.com/petzkod5/floorfable/commit/a8a6d85df545a23e746cd9ba5ed586669acb22f7))
* make kitchen appliances look more realistic ([#474](https://github.com/petzkod5/floorfable/issues/474)) ([e27beb1](https://github.com/petzkod5/floorfable/commit/e27beb164e698ae14372bd23dfda7516a9d88b92))
* tile the wall above countertops ([#471](https://github.com/petzkod5/floorfable/issues/471)) ([9399c43](https://github.com/petzkod5/floorfable/commit/9399c432702bf16641a7aeda18fa44a1cb96e4d8))


### Bug Fixes

* **deps:** bump the production group with 2 updates ([#411](https://github.com/petzkod5/floorfable/issues/411)) ([eaaddfe](https://github.com/petzkod5/floorfable/commit/eaaddfee6b573957ac74f645cdb9ad7cb73df6a5))
* **design:** list every piece that was left out ([#480](https://github.com/petzkod5/floorfable/issues/480)) ([5dc59d4](https://github.com/petzkod5/floorfable/commit/5dc59d4a63d168aa6c0d16c3c40c4a78d4040167))
* **design:** stop saving answers once their Fable is gone ([#481](https://github.com/petzkod5/floorfable/issues/481)) ([cd3da48](https://github.com/petzkod5/floorfable/commit/cd3da483aeb72a892958773d1f9ab871b204e156))
* **stores:** keep the furniture stores working when the catalog sends less ([#362](https://github.com/petzkod5/floorfable/issues/362)) ([7a2f58a](https://github.com/petzkod5/floorfable/commit/7a2f58add85eba7c04d5bd53f3c214d4a0a8d25f))


### Performance Improvements

* ask the database twice, not six times, who is signed in ([#313](https://github.com/petzkod5/floorfable/issues/313)) ([cacddcb](https://github.com/petzkod5/floorfable/commit/cacddcbe724f073c36e0af9c8cb45849ebbbce3c))
* build the sample house once, not for every page ([#331](https://github.com/petzkod5/floorfable/issues/331)) ([0b8e96b](https://github.com/petzkod5/floorfable/commit/0b8e96b3608b58f1429c5c76592f6cdfa386d326))
* change the roof of a very large home twice as fast ([#329](https://github.com/petzkod5/floorfable/issues/329)) ([89caa56](https://github.com/petzkod5/floorfable/commit/89caa56f2925892b57286d2a35c548e68a63fd2c))
* keep People in Admin quick with thousands of accounts ([#339](https://github.com/petzkod5/floorfable/issues/339)) ([87ac9c1](https://github.com/petzkod5/floorfable/commit/87ac9c1d0a3fba27a3d0707cebf3b7b2bd15254a))
* load the library sooner and check homes faster ([#477](https://github.com/petzkod5/floorfable/issues/477)) ([852f01e](https://github.com/petzkod5/floorfable/commit/852f01e268a789ef4b2b337cbcc527ddabd1b8cb))
* rebuild the furniture quickly after an edit ([#332](https://github.com/petzkod5/floorfable/issues/332)) ([70e6d06](https://github.com/petzkod5/floorfable/commit/70e6d06bd3a03a7ccb2330fcdfbefa1e71953396))
* show product pictures in a store almost at once ([#335](https://github.com/petzkod5/floorfable/issues/335)) ([dbbe2bf](https://github.com/petzkod5/floorfable/commit/dbbe2bf9e7c051b58b8d8e3c70147a876b559fbe))
* stop downloading the same plan pictures on every visit ([#333](https://github.com/petzkod5/floorfable/issues/333)) ([3941d7e](https://github.com/petzkod5/floorfable/commit/3941d7e9f91a08efb06c6c6074d75bd67f313733))
* upload photographed floors about 30% faster on mobile connections ([#334](https://github.com/petzkod5/floorfable/issues/334)) ([e12a796](https://github.com/petzkod5/floorfable/commit/e12a79680ee3f5a74f8fd14aeec1cdccd69d4dde))

## [0.6.0](https://github.com/petzkod5/floorfable/compare/v0.5.0...v0.6.0) (2026-12-30)


### Features

* add carpet ([#441](https://github.com/petzkod5/floorfable/issues/441)) ([7a618d1](https://github.com/petzkod5/floorfable/commit/7a618d1574e3c8e23dc26285c7e62464c8246fbe))
* **admin:** choose between 3D models of products ([#379](https://github.com/petzkod5/floorfable/issues/379)) ([2662f33](https://github.com/petzkod5/floorfable/commit/2662f336bd595b8704c64208e2092902abd141bd))
* **assistant:** print what each call costs in the log ([#418](https://github.com/petzkod5/floorfable/issues/418)) ([cc17834](https://github.com/petzkod5/floorfable/commit/cc17834f337720d6727b05f9070ff71bbab149b1))
* build wall ovens and cooktops into cabinets ([#454](https://github.com/petzkod5/floorfable/issues/454)) ([3f73161](https://github.com/petzkod5/floorfable/commit/3f7316194c9339791d2265ff29ec3ccc0744d14e))
* **catalog:** line products up for 3D models and keep results private ([#371](https://github.com/petzkod5/floorfable/issues/371)) ([79260fa](https://github.com/petzkod5/floorfable/commit/79260fad777c1f2105c4c76f1c9f116cee81d180))
* **catalog:** make 3D models from a photo of the product alone ([#415](https://github.com/petzkod5/floorfable/issues/415)) ([095a6ea](https://github.com/petzkod5/floorfable/commit/095a6ea2fe52f6907ed51c1aaa41afcf64791d2f))
* **catalog:** make 3D models of tables without the things on them ([#432](https://github.com/petzkod5/floorfable/issues/432)) ([0461c3b](https://github.com/petzkod5/floorfable/commit/0461c3b989e804411f228b7be9e14c248ca8d5b3))
* **catalog:** make 3D models with TRELLIS.2 and Pixal3D ([#381](https://github.com/petzkod5/floorfable/issues/381)) ([e1fd6fd](https://github.com/petzkod5/floorfable/commit/e1fd6fdfb8ea5720deff9c997ec2eb627b8e8e41))
* **catalog:** make no 3D models of rugs ([#412](https://github.com/petzkod5/floorfable/issues/412)) ([90dcbad](https://github.com/petzkod5/floorfable/commit/90dcbadf8f20d687d2e5c74e4983bb6a2f236ba2))
* **catalog:** publish picked 3D models ([#380](https://github.com/petzkod5/floorfable/issues/380)) ([d433424](https://github.com/petzkod5/floorfable/commit/d43342477b8bb1797a2722cad2b3698818bae6c1))
* **catalog:** read sizes that stores state for one option ([#414](https://github.com/petzkod5/floorfable/issues/414)) ([335b21b](https://github.com/petzkod5/floorfable/commit/335b21bb269bf0915861782b4a0814407b4803a4))
* **catalog:** straighten 3D models of square tables that come out diagonal ([#419](https://github.com/petzkod5/floorfable/issues/419)) ([3ec4974](https://github.com/petzkod5/floorfable/commit/3ec497433255a903d886bee81921df035dac3771))
* choose and place base, drawer and tall cabinets ([#397](https://github.com/petzkod5/floorfable/issues/397)) ([96dda77](https://github.com/petzkod5/floorfable/commit/96dda7764690abb987418d67976eef0d3d80a185))
* choose and place fridges and ranges ([#451](https://github.com/petzkod5/floorfable/issues/451)) ([e0ca905](https://github.com/petzkod5/floorfable/commit/e0ca905e86e9b2255a80d74af84620ccc230c574))
* choose and place glass showers ([#464](https://github.com/petzkod5/floorfable/issues/464)) ([4419cb0](https://github.com/petzkod5/floorfable/commit/4419cb07cf6511a5301a328754d55ac71f9405fb))
* choose and place single and double vanities ([#463](https://github.com/petzkod5/floorfable/issues/463)) ([f8181c4](https://github.com/petzkod5/floorfable/commit/f8181c4e4b247ebe031130ce5221d8447baec282))
* draw and reshape areas of flooring ([#443](https://github.com/petzkod5/floorfable/issues/443)) ([76fd04f](https://github.com/petzkod5/floorfable/commit/76fd04fd83cdca8b57f2f0fb694649025ffc74ab))
* draw countertops and build kitchen islands ([#400](https://github.com/petzkod5/floorfable/issues/400)) ([7a5c046](https://github.com/petzkod5/floorfable/commit/7a5c046d21f569658a9fa2dd333964ab58f2dbde))
* draw store products with their own 3D models ([#383](https://github.com/petzkod5/floorfable/issues/383)) ([cfdf67f](https://github.com/petzkod5/floorfable/commit/cfdf67fe872d1335c929f1477adbcc0e14945a6e))
* fill small gaps in a row of cabinets ([#406](https://github.com/petzkod5/floorfable/issues/406)) ([b4b1a78](https://github.com/petzkod5/floorfable/commit/b4b1a78c906ca8de8f38d4210feb6b4dc7c6bf54))
* hang cabinets on the wall ([#398](https://github.com/petzkod5/floorfable/issues/398)) ([18db4c6](https://github.com/petzkod5/floorfable/commit/18db4c68e08fadb86fd9cecfc39989e8b5565e17))
* hang medicine cabinets on any wall ([#466](https://github.com/petzkod5/floorfable/issues/466)) ([162cd03](https://github.com/petzkod5/floorfable/commit/162cd031c3051f790cd7101369d7e44ae3e155aa))
* hang range hoods and microwaves ([#453](https://github.com/petzkod5/floorfable/issues/453)) ([8c678fb](https://github.com/petzkod5/floorfable/commit/8c678fbad573c5175f8025a85664ecd3552e4dfa))
* join stairs cleanly between floors, and use the Columbia as the sample house ([#410](https://github.com/petzkod5/floorfable/issues/410)) ([ee98eb4](https://github.com/petzkod5/floorfable/commit/ee98eb4c3ad9eb99062374a4d1ddc85546e8c5c0))
* lay a floor in a room ([#440](https://github.com/petzkod5/floorfable/issues/440)) ([c6f105c](https://github.com/petzkod5/floorfable/commit/c6f105c784c4dfd97e618f41de94280fcd605216))
* line cabinets up in rows and corners ([#399](https://github.com/petzkod5/floorfable/issues/399)) ([7a6c741](https://github.com/petzkod5/floorfable/commit/7a6c74112595f254eecde70ccbe6fdb833d266ec))
* line up cabinets that the assistant places ([#407](https://github.com/petzkod5/floorfable/issues/407)) ([1506f8c](https://github.com/petzkod5/floorfable/commit/1506f8c240efcf723bb5d366122af8401f5691f2))
* line up kitchen appliances and measure a home full of cabinets ([#404](https://github.com/petzkod5/floorfable/issues/404)) ([822acc8](https://github.com/petzkod5/floorfable/commit/822acc8e19e821b145232656fae4b2a0ab9c3888))
* put a bench in a glass shower ([#465](https://github.com/petzkod5/floorfable/issues/465)) ([dd77d95](https://github.com/petzkod5/floorfable/commit/dd77d959b03de98a5c28f0a5112047bda4b28028))
* put a dishwasher under the countertop ([#452](https://github.com/petzkod5/floorfable/issues/452)) ([35491b3](https://github.com/petzkod5/floorfable/commit/35491b30de5fc94c395ee84c5735573e4d6f9b82))
* put a shower head over a bathtub ([#467](https://github.com/petzkod5/floorfable/issues/467)) ([98a745c](https://github.com/petzkod5/floorfable/commit/98a745cf6b63497a5de36feee3663d903a873c4c))
* see through the glass of 3D models ([#434](https://github.com/petzkod5/floorfable/issues/434)) ([65ecfb4](https://github.com/petzkod5/floorfable/commit/65ecfb40270f404d4067bfb3cc376b93825ccd23))
* **studio:** choose a Fable first, and find every tool in one panel ([#409](https://github.com/petzkod5/floorfable/issues/409)) ([ffa067e](https://github.com/petzkod5/floorfable/commit/ffa067e3e4bf74fbf9a9231b1551cd9f783f4dc0))
* walk into a glass shower ([#468](https://github.com/petzkod5/floorfable/issues/468)) ([a771b02](https://github.com/petzkod5/floorfable/commit/a771b02f594f75ec85f4e668a8461802618757dc))


### Bug Fixes

* **appliances:** run the chimney of a hood up to the ceiling ([#455](https://github.com/petzkod5/floorfable/issues/455)) ([3b3dc00](https://github.com/petzkod5/floorfable/commit/3b3dc001ae59b9b462cb15014989195b692fdbf7))
* **catalog:** don't read the height of a bed's base as its full height ([#413](https://github.com/petzkod5/floorfable/issues/413)) ([bb43693](https://github.com/petzkod5/floorfable/commit/bb436934107907dd8e9394ade1d3d9e751f16f16))
* **catalog:** read sizes in inches and centimetres side by side ([#429](https://github.com/petzkod5/floorfable/issues/429)) ([9e6ec60](https://github.com/petzkod5/floorfable/commit/9e6ec60d4ca376061d7689776c62c7a3f5b40879))
* **flooring:** start mixing from the chosen color ([#445](https://github.com/petzkod5/floorfable/issues/445)) ([288c678](https://github.com/petzkod5/floorfable/commit/288c678b8df620b43a916663609cea256e6e75cf))
* **furniture:** keep tall products under the ceiling ([#430](https://github.com/petzkod5/floorfable/issues/430)) ([4a1131a](https://github.com/petzkod5/floorfable/commit/4a1131aca2eb463c4b7139e0597886161d66029e))
* let measure-home say so when Chrome closes during a run ([#433](https://github.com/petzkod5/floorfable/issues/433)) ([27f91bf](https://github.com/petzkod5/floorfable/commit/27f91bf80dd5847562dd687fb84e0a76b86be239))
* light every lamp that has a 3D model ([#431](https://github.com/petzkod5/floorfable/issues/431)) ([8190751](https://github.com/petzkod5/floorfable/commit/81907512048ce011cb03b3a7797812612ad075e7))
* **measure-home:** open the home that it measures ([#420](https://github.com/petzkod5/floorfable/issues/420)) ([2c4b715](https://github.com/petzkod5/floorfable/commit/2c4b715ef26370197ba57cd0a751a7b937970495))
* **usage:** record a visit once when requests overlap ([#405](https://github.com/petzkod5/floorfable/issues/405)) ([838d355](https://github.com/petzkod5/floorfable/commit/838d355ec17e48ba8d3b7e2e00fc8789fa6ec9b3))

## [0.5.0](https://github.com/petzkod5/floorfable/compare/v0.4.0...v0.5.0) (2026-12-28)


### Features

* **static:** upload hashed assets to a shared bucket ([#368](https://github.com/petzkod5/floorfable/issues/368)) ([88c1ffd](https://github.com/petzkod5/floorfable/commit/88c1ffdfd5b66fe42bc72ef996dc6bb1623f4e1e))


### Bug Fixes

* **catalog:** give a store back when the worker stops ([#366](https://github.com/petzkod5/floorfable/issues/366)) ([6e49502](https://github.com/petzkod5/floorfable/commit/6e495022d315a0ab4d112013df9e2b6830dd5eca))
* **migrations:** keep the old version serving after a newer migration ([#367](https://github.com/petzkod5/floorfable/issues/367)) ([1880d9a](https://github.com/petzkod5/floorfable/commit/1880d9a1baa7cd1bf0588803a8053abb19cde28e))
* **static:** serve public files from a content-hashed path ([#370](https://github.com/petzkod5/floorfable/issues/370)) ([b799431](https://github.com/petzkod5/floorfable/commit/b799431c55efe8353ec2259360eec0c4b6d2efe5))

## [0.4.0](https://github.com/petzkod5/floorfable/compare/v0.3.0...v0.4.0) (2026-12-28)


### Features

* add furniture on a walk ([#336](https://github.com/petzkod5/floorfable/issues/336)) ([a7a6cc1](https://github.com/petzkod5/floorfable/commit/a7a6cc1742459cc9ac3facee39ed824f53d5218c))
* **assistant:** draw and change whole homes from a conversation ([#348](https://github.com/petzkod5/floorfable/issues/348)) ([ee7e546](https://github.com/petzkod5/floorfable/commit/ee7e546754911fdfba1b4a0f4891d2843d276451))
* copy whole floors, start them empty and remove any of them ([#350](https://github.com/petzkod5/floorfable/issues/350)) ([1f36cb7](https://github.com/petzkod5/floorfable/commit/1f36cb79070939c35bfe12a3b8ce6d78669c35a4))
* draw rooms of any shape and move them with the keyboard ([#354](https://github.com/petzkod5/floorfable/issues/354)) ([55f268c](https://github.com/petzkod5/floorfable/commit/55f268c1600330cc5fa53c51ff8a3a03f4f9a9d5))
* furnish a home with an AI designer ([#299](https://github.com/petzkod5/floorfable/issues/299)) ([b1f2bc9](https://github.com/petzkod5/floorfable/commit/b1f2bc990c59b0c462c78a81fd20efceefada40e))
* give everything you can do to a home a named action ([#306](https://github.com/petzkod5/floorfable/issues/306)) ([99ccf7d](https://github.com/petzkod5/floorfable/commit/99ccf7d6441e1580a94b5872e4cfd9833836240b))
* keep only daily counts of old use ([#326](https://github.com/petzkod5/floorfable/issues/326)) ([df61f78](https://github.com/petzkod5/floorfable/commit/df61f784c213696c651d7607c02a557224403c2b))
* move, add and remove walls in Plan ([#352](https://github.com/petzkod5/floorfable/issues/352)) ([baacf98](https://github.com/petzkod5/floorfable/commit/baacf9850796af89898a6bf75735232dd907605f))
* move, resize and choose doors and windows in Plan ([#353](https://github.com/petzkod5/floorfable/issues/353)) ([045164e](https://github.com/petzkod5/floorfable/commit/045164ec679713cd225f234e54fe61885a9fd426))
* move, turn and remove furniture on a walk ([#337](https://github.com/petzkod5/floorfable/issues/337)) ([6f640ff](https://github.com/petzkod5/floorfable/commit/6f640ffee33addcd9da1817b78d8cc7232ec630e))
* show costs and use in Admin ([#324](https://github.com/petzkod5/floorfable/issues/324)) ([0782576](https://github.com/petzkod5/floorfable/commit/078257630f8197a7c54aea45215825ea25ceeb12))
* start a home from scratch and change its rooms by hand ([#349](https://github.com/petzkod5/floorfable/issues/349)) ([ddefda0](https://github.com/petzkod5/floorfable/commit/ddefda07ae347e7f36b34387f75fd8fd39831876))


### Bug Fixes

* **backup:** keep long backups from failing, and deleted pictures deleted ([#355](https://github.com/petzkod5/floorfable/issues/355)) ([c5ceb80](https://github.com/petzkod5/floorfable/commit/c5ceb802a01568c6f9816afa737565b6f48bb65d))
* **catalog:** keep a store's sizes and import going after a refusal or an odd character ([#356](https://github.com/petzkod5/floorfable/issues/356)) ([1247a55](https://github.com/petzkod5/floorfable/commit/1247a55dfdbeeb508198d957a461bcabad38a4b0))
* **catalog:** keep reading stores and copying pictures after one bad answer ([#347](https://github.com/petzkod5/floorfable/issues/347)) ([6b422a0](https://github.com/petzkod5/floorfable/commit/6b422a0e5cc87c7fcf8bb0a012901f1015b2a6a3))
* open the ground in front of basement doors in the notch of a house ([#346](https://github.com/petzkod5/floorfable/issues/346)) ([d30224e](https://github.com/petzkod5/floorfable/commit/d30224e58cc9ed3019451eea204a9631c31e3702))
* say exactly why a plan failed, and mend six slips in the studio and Admin ([#345](https://github.com/petzkod5/floorfable/issues/345)) ([e9c801f](https://github.com/petzkod5/floorfable/commit/e9c801faa3d56c203dfc56161f92d133286c5661))
* **stage:** keep a turn that only fits after moving the piece ([#344](https://github.com/petzkod5/floorfable/issues/344)) ([cb90ccd](https://github.com/petzkod5/floorfable/commit/cb90ccd52aea8e1112ce130fff2b82c81c884737))
* **usage:** log lost events once a minute ([#341](https://github.com/petzkod5/floorfable/issues/341)) ([b0b327c](https://github.com/petzkod5/floorfable/commit/b0b327c92a9609ba88ca4c09916a52b7c9452aef))


### Performance Improvements

* bring the light indoors about three times sooner ([#328](https://github.com/petzkod5/floorfable/issues/328)) ([0b6795d](https://github.com/petzkod5/floorfable/commit/0b6795d671f43f74be060f69b7251748df0bad76))
* go back to the whole house without a pause ([#338](https://github.com/petzkod5/floorfable/issues/338)) ([16ef26f](https://github.com/petzkod5/floorfable/commit/16ef26f38a174bc23abe3f8aa5caddea77f265a1))
* light the rooms at once when you walk through a home again ([#330](https://github.com/petzkod5/floorfable/issues/330)) ([eb38e2a](https://github.com/petzkod5/floorfable/commit/eb38e2a278f0e0430691dcbe8e6ce2203c2fdf05))
* light the rooms sooner after moving furniture ([#340](https://github.com/petzkod5/floorfable/issues/340)) ([e9043ba](https://github.com/petzkod5/floorfable/commit/e9043bae6899baa4bb6a42b8cc89736152393713))

## [0.3.0](https://github.com/petzkod5/floorfable/compare/v0.2.0...v0.3.0) (2026-12-27)


### Features

* **admin:** show which account an invite made ([#256](https://github.com/petzkod5/floorfable/issues/256)) ([c85548f](https://github.com/petzkod5/floorfable/commit/c85548f874ef7dcf83888c60914f782ef0ab767a))
* ask Claude through one module that records every call ([#310](https://github.com/petzkod5/floorfable/issues/310)) ([1be6895](https://github.com/petzkod5/floorfable/commit/1be6895c7b9a02ab1814885b55049ba345195167))
* back up and restore ([#300](https://github.com/petzkod5/floorfable/issues/300)) ([f878fe6](https://github.com/petzkod5/floorfable/commit/f878fe6f02ba51a4c98f0a6716208c1422826f3f))
* bring people back to their readings ([#282](https://github.com/petzkod5/floorfable/issues/282)) ([7af2a2f](https://github.com/petzkod5/floorfable/commit/7af2a2f011e90e44d6d772f5d985cba9edadc994))
* browse store furniture and place it in the home ([#217](https://github.com/petzkod5/floorfable/issues/217)) ([99890ac](https://github.com/petzkod5/floorfable/commit/99890ac679bd458c7e96e603be031171cf873217))
* delete what nobody needs any more ([#280](https://github.com/petzkod5/floorfable/issues/280)) ([f7abbd5](https://github.com/petzkod5/floorfable/commit/f7abbd5c5ccddbaaf6f7582081ee758a40ae0d1c))
* draw store products as furniture instead of blocks ([#214](https://github.com/petzkod5/floorfable/issues/214)) ([edbec28](https://github.com/petzkod5/floorfable/commit/edbec2869800608cffd2e4fe6fb439b7bcf8078d))
* frame doorways and give the house a front door ([#268](https://github.com/petzkod5/floorfable/issues/268)) ([8f31b93](https://github.com/petzkod5/floorfable/commit/8f31b935371a67e8ca02f59c786de63bec703259))
* furnish small rooms sensibly and light every room at night ([#258](https://github.com/petzkod5/floorfable/issues/258)) ([e1c5e0d](https://github.com/petzkod5/floorfable/commit/e1c5e0d76457255026a3fa8bec565185a8be4ddc))
* give missing pages and shared links Floorfable's look ([#236](https://github.com/petzkod5/floorfable/issues/236)) ([fc54722](https://github.com/petzkod5/floorfable/commit/fc547220330533e802bb9e901a28f5ebb94de0e7))
* give panels, buttons and edges one look ([#274](https://github.com/petzkod5/floorfable/issues/274)) ([662a7d1](https://github.com/petzkod5/floorfable/commit/662a7d16730dff6ca2b6197738908dde4745a858))
* give store furniture better general models ([#221](https://github.com/petzkod5/floorfable/issues/221)) ([e3e27ac](https://github.com/petzkod5/floorfable/commit/e3e27aca7f81c645e63d16b8bcde8a0fa04a7d7e))
* help people whose browser can't show 3D ([#241](https://github.com/petzkod5/floorfable/issues/241)) ([f1d4590](https://github.com/petzkod5/floorfable/commit/f1d45909ecc5e3e9cfa297a16a53b189a13ce32b))
* include the licences of the software in Floorfable ([#251](https://github.com/petzkod5/floorfable/issues/251)) ([215ccf6](https://github.com/petzkod5/floorfable/commit/215ccf6fcd0a58597b8322cb289a577b6020d3de))
* keep accounts, invites and Fables in Postgres ([#228](https://github.com/petzkod5/floorfable/issues/228)) ([7ab3c2f](https://github.com/petzkod5/floorfable/commit/7ab3c2f6c3939f7ebd8d75dca632cf295bca111c))
* keep focus, shortcuts and contrast usable for everyone ([#267](https://github.com/petzkod5/floorfable/issues/267)) ([c116305](https://github.com/petzkod5/floorfable/commit/c116305fb74aeb5243b8e579a41a455e7792abc1))
* keep pictures in RustFS ([#248](https://github.com/petzkod5/floorfable/issues/248)) ([ea1070e](https://github.com/petzkod5/floorfable/commit/ea1070efbf9bfd0f22f3f820e9a97e25099791c4))
* make Admin comfortable with many people and on phones ([#269](https://github.com/petzkod5/floorfable/issues/269)) ([93714a7](https://github.com/petzkod5/floorfable/commit/93714a784396ce9e9ec8d53ed798115fcce7b621))
* make the Roof and Plan picture pages useful ([#273](https://github.com/petzkod5/floorfable/issues/273)) ([193cda7](https://github.com/petzkod5/floorfable/commit/193cda7567e2253c70d18905acf3d0af01e15aeb))
* model ten more standout store designs ([#224](https://github.com/petzkod5/floorfable/issues/224)) ([cbbb2ac](https://github.com/petzkod5/floorfable/commit/cbbb2acb857b9551b5659393ef62eaaa24f7a4a6))
* open the last Fable and show new people where to upload ([#312](https://github.com/petzkod5/floorfable/issues/312)) ([2dd0d58](https://github.com/petzkod5/floorfable/commit/2dd0d583847b074f8e120f418b3f6a05ea508898))
* paint and turn the home with the keyboard ([#259](https://github.com/petzkod5/floorfable/issues/259)) ([2663875](https://github.com/petzkod5/floorfable/commit/266387518e5704a77153fdec61f3a4517e0bcd23))
* read plans in a worker, beside the old way ([#276](https://github.com/petzkod5/floorfable/issues/276)) ([2b82726](https://github.com/petzkod5/floorfable/commit/2b8272671fc5485eab1f3ade413c142536e37e1a))
* read plans through the worker ([#277](https://github.com/petzkod5/floorfable/issues/277)) ([8a0fbff](https://github.com/petzkod5/floorfable/commit/8a0fbff81ae5897703ed1037caeb6857ddf2185e))
* record which parts of Floorfable people use ([#320](https://github.com/petzkod5/floorfable/issues/320)) ([01b06ba](https://github.com/petzkod5/floorfable/commit/01b06baf8d8e0c812d07b7632609c3e9bbe826c5))
* restrict which scripts pages may run ([#240](https://github.com/petzkod5/floorfable/issues/240)) ([405183a](https://github.com/petzkod5/floorfable/commit/405183a73db3716aa185842109dc31baa2abff1e))
* say that the home is loading, and bring it back into view ([#249](https://github.com/petzkod5/floorfable/issues/249)) ([758ebdd](https://github.com/petzkod5/floorfable/commit/758ebdd9dd1ec0a0a6aaed2df3ad03ff04c9a1be))
* say what Floorfable keeps and who sees your plans ([#257](https://github.com/petzkod5/floorfable/issues/257)) ([65608d4](https://github.com/petzkod5/floorfable/commit/65608d4e391018dfc0af9d8fde2e6ad2b035b7ca))
* say whether people can use the app ([#281](https://github.com/petzkod5/floorfable/issues/281)) ([d80068d](https://github.com/petzkod5/floorfable/commit/d80068d6221dba43ba6213c524b307ae8baf9620))
* show a helpful page when the app crashes ([#244](https://github.com/petzkod5/floorfable/issues/244)) ([48494ee](https://github.com/petzkod5/floorfable/commit/48494ee985fa5929e4fd7355b098f60cb07803b6))
* show what each person's readings cost ([#278](https://github.com/petzkod5/floorfable/issues/278)) ([a6d13ed](https://github.com/petzkod5/floorfable/commit/a6d13edd85001db5a8ad5e23dae0cfaa34053f36))
* start everything with one Compose file ([#279](https://github.com/petzkod5/floorfable/issues/279)) ([4a9b688](https://github.com/petzkod5/floorfable/commit/4a9b688fd31da953e1f7b2eafe246f47ffc2045c))
* start Postgres and RustFS for development and tests ([#218](https://github.com/petzkod5/floorfable/issues/218)) ([91a77f0](https://github.com/petzkod5/floorfable/commit/91a77f0c3ea7dd472b906ef7f4018a93accfcae2))
* try it with 100 people and say when to grow ([#311](https://github.com/petzkod5/floorfable/issues/311)) ([d8ae461](https://github.com/petzkod5/floorfable/commit/d8ae461cd3acb7d4c3a42ed94810a112e0b2f040))
* warn that floors can't be added to a home later ([#239](https://github.com/petzkod5/floorfable/issues/239)) ([5d160f7](https://github.com/petzkod5/floorfable/commit/5d160f7f8c5a39380ca13117f1f419a0395be9b7))


### Bug Fixes

* **admin:** say what really happened ([#254](https://github.com/petzkod5/floorfable/issues/254)) ([2888352](https://github.com/petzkod5/floorfable/commit/2888352f0fed33a9ab510941439251ed1871dca2))
* check what visitors send when they start signing in ([#200](https://github.com/petzkod5/floorfable/issues/200)) ([1094afa](https://github.com/petzkod5/floorfable/commit/1094afa960d8518a04b7500237e5057b6c07060d))
* clear up small faults in the 3D home and photos ([#266](https://github.com/petzkod5/floorfable/issues/266)) ([bd1557c](https://github.com/petzkod5/floorfable/commit/bd1557cb7cd470f323352c2cd1b9440a53845eff))
* clear up the dock's hints, tips and arrows ([#242](https://github.com/petzkod5/floorfable/issues/242)) ([e417c88](https://github.com/petzkod5/floorfable/commit/e417c882959a0ff95d946f424ca8dbb3b47b657f))
* explain reading problems without technical details ([#215](https://github.com/petzkod5/floorfable/issues/215)) ([5cf6b0a](https://github.com/petzkod5/floorfable/commit/5cf6b0ae7610561f7722e1630b279933c4408999))
* get the city, the date and the location right for real sunlight ([#247](https://github.com/petzkod5/floorfable/issues/247)) ([ac3b457](https://github.com/petzkod5/floorfable/commit/ac3b45732c22278d2c8a63b1f0c013a6237b82fd))
* keep a floor that was read again when others are added ([#225](https://github.com/petzkod5/floorfable/issues/225)) ([48205e1](https://github.com/petzkod5/floorfable/commit/48205e1d2e97f7c6efad4ab42ab19e8a42196e12))
* keep Admin in step with what is saved and who is signed in ([#229](https://github.com/petzkod5/floorfable/issues/229)) ([7749f11](https://github.com/petzkod5/floorfable/commit/7749f11946066caf3fa883e6654292c55e28119e))
* keep Floorfable quick while many people sign in ([#250](https://github.com/petzkod5/floorfable/issues/250)) ([8561169](https://github.com/petzkod5/floorfable/commit/85611697a531b6e0308d45d790a5dcd0c7493eb0))
* keep menus and lists usable at 200% and 400% zoom ([#272](https://github.com/petzkod5/floorfable/issues/272)) ([1a54482](https://github.com/petzkod5/floorfable/commit/1a5448213345acc348d6287d07652fb88f79877a))
* keep nothing in the database that lets someone in ([#262](https://github.com/petzkod5/floorfable/issues/262)) ([178e627](https://github.com/petzkod5/floorfable/commit/178e6278806de71366b3b54e861766ee92c4e2c7))
* keep room names apart and open the room that was tapped ([#231](https://github.com/petzkod5/floorfable/issues/231)) ([9a88740](https://github.com/petzkod5/floorfable/commit/9a8874079222c5ec6db83b7714456ca045c4035e))
* keep saved photos apart for each person ([#232](https://github.com/petzkod5/floorfable/issues/232)) ([2288217](https://github.com/petzkod5/floorfable/commit/2288217a14a34a6b1ee7b8bf85fea13d59ce2e93))
* keep the dock and the floor buttons visible on small screens ([#237](https://github.com/petzkod5/floorfable/issues/237)) ([80538dc](https://github.com/petzkod5/floorfable/commit/80538dcbea4457f11f7b30f92b62ff5c4ee75bb8))
* keep the roof out of the rooms below it ([#238](https://github.com/petzkod5/floorfable/issues/238)) ([e6ee7c5](https://github.com/petzkod5/floorfable/commit/e6ee7c50aea02bc06527c4632cd6af3c5433f58b))
* keep what people type, drop or do while the app is busy ([#243](https://github.com/petzkod5/floorfable/issues/243)) ([169a0a5](https://github.com/petzkod5/floorfable/commit/169a0a5641b94784aae72efe22c921280257195d))
* keep white walls white on a walk ([#230](https://github.com/petzkod5/floorfable/issues/230)) ([c8c24a2](https://github.com/petzkod5/floorfable/commit/c8c24a25d2ab74c6d1697f03fe41422be2d8e6d2))
* leave out Node versions that ask Claude one question at a time ([#318](https://github.com/petzkod5/floorfable/issues/318)) ([56e0ed6](https://github.com/petzkod5/floorfable/commit/56e0ed631d31d7150ef53c2bc0609f787aaa3cd0))
* let people try again after a plan was refused ([#199](https://github.com/petzkod5/floorfable/issues/199)) ([212e976](https://github.com/petzkod5/floorfable/commit/212e97601a1236b9f73f7e42f9e25baccdbe32c3))
* let the arrow keys move furniture again after Undo ([#227](https://github.com/petzkod5/floorfable/issues/227)) ([33d8540](https://github.com/petzkod5/floorfable/commit/33d8540521d6f85854ea4aabd641ce5b400e87bb))
* limit password emails per address ([#222](https://github.com/petzkod5/floorfable/issues/222)) ([52f3c51](https://github.com/petzkod5/floorfable/commit/52f3c51f983d275ae8b23f8df128f4f8255e8857))
* make Your Fables clear and safe to use ([#270](https://github.com/petzkod5/floorfable/issues/270)) ([8032a79](https://github.com/petzkod5/floorfable/commit/8032a7979a2cd4b662f82950cc2280acf210cb24))
* put a sample floor that was read again back into the whole house ([#322](https://github.com/petzkod5/floorfable/issues/322)) ([77f599a](https://github.com/petzkod5/floorfable/commit/77f599a6a339272647fbcfa03e56fabcf730585f))
* refuse to start with damaged settings ([#261](https://github.com/petzkod5/floorfable/issues/261)) ([cd75850](https://github.com/petzkod5/floorfable/commit/cd75850871f144c8fc2cd416a0a4686a12510da7))
* refuse unsupported pictures before opening them ([#197](https://github.com/petzkod5/floorfable/issues/197)) ([cc57eb0](https://github.com/petzkod5/floorfable/commit/cc57eb02d434f7cda7a333bb74089902d8ac2a6d))
* remove the white and black edges around stairs, windows and gables ([#233](https://github.com/petzkod5/floorfable/issues/233)) ([ffa1156](https://github.com/petzkod5/floorfable/commit/ffa1156596c3afdf21351f349c2bb459757bab0e))
* repair and furnish the sample house ([#234](https://github.com/petzkod5/floorfable/issues/234)) ([537ce48](https://github.com/petzkod5/floorfable/commit/537ce482e7e5b0ec6a69ce76c332dba76a844d6e))
* say the right thing while people join, and try emails again ([#252](https://github.com/petzkod5/floorfable/issues/252)) ([b486748](https://github.com/petzkod5/floorfable/commit/b486748b4a7fbda6cf929c78efe06d933c558d94))
* shrink pictures while they are unpacked ([#226](https://github.com/petzkod5/floorfable/issues/226)) ([e11441c](https://github.com/petzkod5/floorfable/commit/e11441c48369833b44faf6b607347258f2192368))
* small fixes for the Alpha ([#263](https://github.com/petzkod5/floorfable/issues/263)) ([0824bab](https://github.com/petzkod5/floorfable/commit/0824bab2c7cbfbf85be80e86e144add5e099710d))
* stop reading a request at its size limit ([#216](https://github.com/petzkod5/floorfable/issues/216)) ([57fe005](https://github.com/petzkod5/floorfable/commit/57fe00553872afe9aa52d2fcccd28209e391dcc8))
* **studio:** make furniture easy to find and place ([#255](https://github.com/petzkod5/floorfable/issues/255)) ([010c1ed](https://github.com/petzkod5/floorfable/commit/010c1ed02dbd405a44ddae63e35dc329b663bddf))
* use plainer words in the app ([#264](https://github.com/petzkod5/floorfable/issues/264)) ([2dbf6aa](https://github.com/petzkod5/floorfable/commit/2dbf6aa7888e419e473192a3888109677cb6393d))

## [0.2.0](https://github.com/petzkod5/floorfable/compare/v0.1.0...v0.2.0) (2026-12-25)


### Features

* add a test account for local development ([#37](https://github.com/petzkod5/floorfable/issues/37)) ([2a94762](https://github.com/petzkod5/floorfable/commit/2a947623eefd89d6628e20f2f57f9142567b422e))
* add furniture on the plan ([#108](https://github.com/petzkod5/floorfable/issues/108)) ([1298d08](https://github.com/petzkod5/floorfable/commit/1298d08dbf41d6564cea516ccaa4ecebc206a61e))
* **catalog:** add a furniture catalog service ([#12](https://github.com/petzkod5/floorfable/issues/12)) ([cb7603e](https://github.com/petzkod5/floorfable/commit/cb7603e81f5d4597ca7d1971662544fdf1855fb9))
* change floors with a thin stack at the side ([#76](https://github.com/petzkod5/floorfable/issues/76)) ([4059873](https://github.com/petzkod5/floorfable/commit/4059873e4d52d565fc51ba340380e692c26fda25))
* choose who can create an account ([#104](https://github.com/petzkod5/floorfable/issues/104)) ([c3fdf0a](https://github.com/petzkod5/floorfable/commit/c3fdf0ae417792461ce6e85dd64202fc43593916))
* control daylight and graphics from a settings menu ([#41](https://github.com/petzkod5/floorfable/issues/41)) ([b8e2ec4](https://github.com/petzkod5/floorfable/commit/b8e2ec45537e82b9d8a83419cd766908d1a08533))
* draw the 3D view with WebGPU ([#98](https://github.com/petzkod5/floorfable/issues/98)) ([99bb733](https://github.com/petzkod5/floorfable/commit/99bb7330e9ec032ca4f44e4ce1279c436f0a697e))
* focus photos and walks like a camera ([#123](https://github.com/petzkod5/floorfable/issues/123)) ([f45ed2d](https://github.com/petzkod5/floorfable/commit/f45ed2d228dc39884b42715ea5083eba978e0fd0))
* give furniture and surfaces real finishes ([#109](https://github.com/petzkod5/floorfable/issues/109)) ([6aee6a2](https://github.com/petzkod5/floorfable/commit/6aee6a26ddec85e835d33b339b1940ae78c71172))
* give the sign-in pages one pane in a rendered room ([#81](https://github.com/petzkod5/floorfable/issues/81)) ([9ed7c69](https://github.com/petzkod5/floorfable/commit/9ed7c69347d8fb3bf8549cfea08705abce6f8eec))
* give the studio a graphite look and one dock ([#64](https://github.com/petzkod5/floorfable/issues/64)) ([4e1582e](https://github.com/petzkod5/floorfable/commit/4e1582e23930cac9243b4e2328b0afb4f4faeebf))
* give windows sashes, casing and sills ([#128](https://github.com/petzkod5/floorfable/issues/128)) ([bb323f0](https://github.com/petzkod5/floorfable/commit/bb323f00804b954870a719013b3375ffd1fc678f))
* invite people by email ([#107](https://github.com/petzkod5/floorfable/issues/107)) ([9ea2b6f](https://github.com/petzkod5/floorfable/commit/9ea2b6fc1927e6c47d7b984a24e27ef2e7576153))
* join floors into one house with stairs and a roof ([#56](https://github.com/petzkod5/floorfable/issues/56)) ([c77e293](https://github.com/petzkod5/floorfable/commit/c77e293cb1fce005a9661bf81ed447b8adc49e9b))
* keep furniture in each Fable ([#36](https://github.com/petzkod5/floorfable/issues/36)) ([1f8ce31](https://github.com/petzkod5/floorfable/commit/1f8ce31601ec961a6176ddde0fb35cbd1b2809e8))
* let the sky, the sun and lamps glow and light rooms with lamps ([#121](https://github.com/petzkod5/floorfable/issues/121)) ([90566db](https://github.com/petzkod5/floorfable/commit/90566db23571375dab7ea53e23f5167b741b759d))
* light rooms by their windows on a walk ([#119](https://github.com/petzkod5/floorfable/issues/119)) ([960e6b8](https://github.com/petzkod5/floorfable/commit/960e6b817cfc389664548047cd8e651802f4f4f2))
* make someone an admin ([#117](https://github.com/petzkod5/floorfable/issues/117)) ([0a58214](https://github.com/petzkod5/floorfable/commit/0a58214faba504b719d600fe8a04f9a9c6fcafea))
* move, turn and remove furniture on the plan ([#102](https://github.com/petzkod5/floorfable/issues/102)) ([e4b8a38](https://github.com/petzkod5/floorfable/commit/e4b8a3899dadf128f9bcf76b913e4c509c2972db))
* open a Fable in its last view ([#101](https://github.com/petzkod5/floorfable/issues/101)) ([8e35a86](https://github.com/petzkod5/floorfable/commit/8e35a866ce8578bbaa1522154ded8fdb2970a089))
* paint floor and wall textures in code ([#31](https://github.com/petzkod5/floorfable/issues/31)) ([a46a958](https://github.com/petzkod5/floorfable/commit/a46a95872aa020fc1352d59f6fa56f2a03b23c13))
* paint walls, ceilings and frames in an edit mode ([#28](https://github.com/petzkod5/floorfable/issues/28)) ([6127238](https://github.com/petzkod5/floorfable/commit/6127238a183507d89acca24224008d788658f492))
* put the side panel and top bar in a home menu ([#80](https://github.com/petzkod5/floorfable/issues/80)) ([2d5967c](https://github.com/petzkod5/floorfable/commit/2d5967ca452a729fcbd026d37aaaac0ac21159b9))
* read what admins did in the audit log ([#116](https://github.com/petzkod5/floorfable/issues/116)) ([7f1b100](https://github.com/petzkod5/floorfable/commit/7f1b1007ed9af2ccf641ba2205de5c0157f4404b))
* reflect rooms in mirrors and dark windows ([#114](https://github.com/petzkod5/floorfable/issues/114)) ([078a9e3](https://github.com/petzkod5/floorfable/commit/078a9e3d2fc78b8135a9691aca21c747700e6f61))
* remove the sample page ([#30](https://github.com/petzkod5/floorfable/issues/30)) ([8c224d8](https://github.com/petzkod5/floorfable/commit/8c224d889244fc5b01729fd367bf78b1fb8822b2))
* save Fables automatically ([#85](https://github.com/petzkod5/floorfable/issues/85)) ([e50dcae](https://github.com/petzkod5/floorfable/commit/e50dcae81a75cbf3add37028fb084425d7dc341f))
* see, block and delete people ([#115](https://github.com/petzkod5/floorfable/issues/115)) ([1c4ab86](https://github.com/petzkod5/floorfable/commit/1c4ab863e734bff5ed787e7bc7a98abdac505bf5))
* send an invite again or cancel it ([#118](https://github.com/petzkod5/floorfable/issues/118)) ([9ba8faf](https://github.com/petzkod5/floorfable/commit/9ba8faf2a3b2a53afee0e019496e9dc4a159fcff))
* send email through an SMTP service ([#99](https://github.com/petzkod5/floorfable/issues/99)) ([5f7d090](https://github.com/petzkod5/floorfable/commit/5f7d0905ff0fc740fec6c4b7f72be20db544d9b8))
* sharpen the view when it stands still ([#105](https://github.com/petzkod5/floorfable/issues/105)) ([7716800](https://github.com/petzkod5/floorfable/commit/7716800eaec1d077de1df17fb32048c8f86a5a50))
* show paint in the colour that was picked ([#103](https://github.com/petzkod5/floorfable/issues/103)) ([f375350](https://github.com/petzkod5/floorfable/commit/f37535033cafbcd637b4a45a42c2db3ce64de5dd))
* show the rooms around you on a compass while you walk ([#75](https://github.com/petzkod5/floorfable/issues/75)) ([7d94432](https://github.com/petzkod5/floorfable/commit/7d9443242d8c130896cef24c5a9958a8edad00b6))
* show weave and wood grain on furniture ([#110](https://github.com/petzkod5/floorfable/issues/110)) ([4238771](https://github.com/petzkod5/floorfable/commit/42387716f02af01fca237f3f2598bb4faa01e434))
* soften sun shadows with distance ([#106](https://github.com/petzkod5/floorfable/issues/106)) ([c3b69e0](https://github.com/petzkod5/floorfable/commit/c3b69e003c5e5bae0caa8957bf263eb0648d48ca))
* take a photo of any view ([#27](https://github.com/petzkod5/floorfable/issues/27)) ([9205aab](https://github.com/petzkod5/floorfable/commit/9205aaba5f69dd8e82c3bafd3c0928800c1ac336))
* tell visitors apart behind Cloudflare ([#100](https://github.com/petzkod5/floorfable/issues/100)) ([aff1cd4](https://github.com/petzkod5/floorfable/commit/aff1cd4be251cfe487e39e72a24a407063ed0959))
* turn sign-in off in an emergency ([#120](https://github.com/petzkod5/floorfable/issues/120)) ([b86f799](https://github.com/petzkod5/floorfable/commit/b86f799c7f86b8b87a7a49bb2b24c9fbf3fd6c75))
* turn the sample home on the sign-in page ([#29](https://github.com/petzkod5/floorfable/issues/29)) ([b295950](https://github.com/petzkod5/floorfable/commit/b295950e74bde467cbac9463550ddcf5dc3a495e))
* undo and redo paint, roof changes and new readings ([#78](https://github.com/petzkod5/floorfable/issues/78)) ([2089c78](https://github.com/petzkod5/floorfable/commit/2089c786c1fce92246e9f795c5c6f19d8827301f))
* use the plan with a keyboard and a screen reader ([#112](https://github.com/petzkod5/floorfable/issues/112)) ([0484a6c](https://github.com/petzkod5/floorfable/commit/0484a6c448a9a160e57b8735604f60e2e780ddb6))
* walk through your home on a live floor plan ([#83](https://github.com/petzkod5/floorfable/issues/83)) ([8a14169](https://github.com/petzkod5/floorfable/commit/8a14169a28bc7068924b1ea96590262adcad1412))


### Bug Fixes

* keep hall shadows and floor reflections steady on a walk ([#127](https://github.com/petzkod5/floorfable/issues/127)) ([d1fa3ce](https://github.com/petzkod5/floorfable/commit/d1fa3cea07d476cb8220369b5048c6fed8467f51))
* keep lower roofs out of the rooms above ([#126](https://github.com/petzkod5/floorfable/issues/126)) ([afe2db3](https://github.com/petzkod5/floorfable/commit/afe2db37d56f195296cc43bb90d985f009c47e92))
* keep sunlit floors clean while the walls rise ([#133](https://github.com/petzkod5/floorfable/issues/133)) ([ce2d1f6](https://github.com/petzkod5/floorfable/commit/ce2d1f6574977027ae833d46b210672b0ac7e7df))
* recognise a PDF that was read before ([#58](https://github.com/petzkod5/floorfable/issues/58)) ([2e96b28](https://github.com/petzkod5/floorfable/commit/2e96b281a9c875c0c0faf31224d51d8abf6b3a97))
* stop floors flickering over the walls below ([#113](https://github.com/petzkod5/floorfable/issues/113)) ([2ea6836](https://github.com/petzkod5/floorfable/commit/2ea6836841381f6ea17476e78024603452b90c7f))


### Performance Improvements

* build a walk's shaders before you look around ([#132](https://github.com/petzkod5/floorfable/issues/132)) ([97ec79c](https://github.com/petzkod5/floorfable/commit/97ec79c60ffeddc2936b567e65982443ee623967))
* **catalog:** list furniture up to 20 times faster in a big catalog ([#63](https://github.com/petzkod5/floorfable/issues/63)) ([065fe69](https://github.com/petzkod5/floorfable/commit/065fe69c6fe0385d64e7bbad1c14dc9dc51d9d9a))
* **catalog:** save only what changed when a store is read again ([#57](https://github.com/petzkod5/floorfable/issues/57)) ([a1ea9ea](https://github.com/petzkod5/floorfable/commit/a1ea9eaf1a89fbfc0983a333d6ae3ddd874b1615))
* find the roof about 10 times faster ([#59](https://github.com/petzkod5/floorfable/issues/59)) ([fcb8635](https://github.com/petzkod5/floorfable/commit/fcb8635afda784346a76d15f094dfd42bb326ac4))
* finish photos 8 to 10 times faster ([#122](https://github.com/petzkod5/floorfable/issues/122)) ([3d45f17](https://github.com/petzkod5/floorfable/commit/3d45f17dbc28186743c235ef9763696f2edc0399))
* furnish homes about 3 times faster ([#60](https://github.com/petzkod5/floorfable/issues/60)) ([b36dbe8](https://github.com/petzkod5/floorfable/commit/b36dbe8cc942d846c6c751337f313f20c057143a))
* keep the furniture when the roof changes ([#77](https://github.com/petzkod5/floorfable/issues/77)) ([8763885](https://github.com/petzkod5/floorfable/commit/87638855ee805b3aee4e9bde5ee62b900d98ef74))
* keep walks smooth on integrated graphics while the sun moves ([#129](https://github.com/petzkod5/floorfable/issues/129)) ([659a737](https://github.com/petzkod5/floorfable/commit/659a7373f162603d9a40d2a149bafc027e74b910))
* look for the way in without measuring twice ([#61](https://github.com/petzkod5/floorfable/issues/61)) ([14347a7](https://github.com/petzkod5/floorfable/commit/14347a7ce6867bc041d63b58176f985dc58f8b00))
* paint floor and wall textures 3 to 5 times faster ([#62](https://github.com/petzkod5/floorfable/issues/62)) ([b46a9c7](https://github.com/petzkod5/floorfable/commit/b46a9c762d385ec4882b9cfceea7f805ddfb9a25))
* prepare uploaded pictures 6 to 10 times faster ([#42](https://github.com/petzkod5/floorfable/issues/42)) ([7a50583](https://github.com/petzkod5/floorfable/commit/7a50583574205bb26252646155e7f39029c47698))
* skip rooms hidden behind walls, for up to 23% less graphics work ([#82](https://github.com/petzkod5/floorfable/issues/82)) ([1126763](https://github.com/petzkod5/floorfable/commit/112676325521cda962c6cae8d3114288cae5c764))
* turn the sun on with a shorter stall on WebGPU ([#111](https://github.com/petzkod5/floorfable/issues/111)) ([95758f5](https://github.com/petzkod5/floorfable/commit/95758f597d169b6193d4a79df47f7e9e6cd4810a))

## 0.1.0 (2026-12-22)


### Features

* test, release and publish Floorfable automatically ([#24](https://github.com/petzkod5/floorfable/issues/24)) ([25edcde](https://github.com/petzkod5/floorfable/commit/25edcde9b4c408262c749d86f4b118623f6b3c5c))
