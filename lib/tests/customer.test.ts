import { test } from "node:test";
import assert from "node:assert/strict";

import { products } from "../catalog";
import { prisma } from "../db";
import { createRequire } from "node:module";
import { saveProfile, setFavorite } from "../../app/account/actions";
import { signIn } from "../../app/auth/actions";

test("customer sign-in, profile, wishlist and cart with stubbed services", async t => {
  const load = createRequire(__filename);
  const user = { email: "test@example.invalid", app_metadata: {}, user_metadata: {} };
  const auth = {
    getUser: async () => ({ data: { user } }),
    signInWithPassword: async () => ({ data: { user } }),
  };
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test";
  t.mock.method(load("next/headers"), "cookies", async () => ({}));
  t.mock.method(load("@supabase/ssr/dist/main/createServerClient"), "createServerClient", () => ({auth}));
  t.mock.method(load("next/cache"), "revalidatePath", () => {});
  function stub(target: object, key: string, impl: (...args: never[]) => unknown) {
    const fn = t.mock.fn(impl);
    Object.assign(target, { [key]: fn });
    return fn;
  }
  const account = { id: "customer", email: user.email, name: "Test", disabled: false };
  stub(prisma.user, "upsert", async () => account);
  stub(prisma.user, "findUnique", async () => account);
  stub(prisma.userProfile, "findUnique", async () => null);
  const form = new FormData();
  form.set("email", user.email);
  form.set("password", "test-only");
  async function redirected(path: string) {
    await assert.rejects(signIn(form), (e: Error & {digest?:string}) => !!e.digest?.includes(";"+path+";"));
  }
  await redirected("/account/profile?welcome=1");
  form.set("next", "wishlist");
  await redirected("/account/wishlist");
  form.set("next", "checkout");
  await redirected("/checkout");
  const update = t.mock.fn(async () => ({}));
  const create = t.mock.fn(async () => ({}));
  stub(prisma, "$transaction", async (fn: (tx:object) => Promise<void>) =>
    fn({ user: {update}, address: {findFirst: async () => null, create} }));
  for (const [key, value] of Object.entries({name:"Test",phone:"+91 90000 00000",line1:"House 12",city:"Pune",state:"Maharashtra",postalCode:"411001"})) form.set(key,value);
  assert.equal(await saveProfile("",form),"Profile saved.");
  assert.deepEqual(update.mock.calls[0].arguments, [{where:{id:account.id,disabled:false},data:{name:"Test",profile:{upsert:{create:{phone:"9000000000"},update:{phone:"9000000000"}}}}}]);
  assert.equal(create.mock.callCount(),1);
  form.set("phone","123");
  assert.match(await saveProfile("",form),/mobile/);
  assert.equal(update.mock.callCount(),1);
  stub(prisma.product,"findFirst", async () => ({id:"item"}));
  stub(prisma.wishlist,"upsert", async () => ({id:"list"}));
  const add = stub(prisma.wishlistItem,"upsert", async () => ({}));
  const remove = stub(prisma.wishlistItem,"deleteMany", async () => ({}));
  assert.equal(await setFavorite("item",true),true);
  assert.equal(add.mock.callCount(),1);
  await setFavorite("item",false);
  assert.deepEqual(remove.mock.calls[0].arguments,[{where:{wishlist:{userId:account.id},productId:"item"}}]);
  const storage = new Map<string,string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key:string) => storage.get(key) ?? null,
    setItem: (key:string, value:string) => storage.set(key,value),
    removeItem: (key:string) => storage.delete(key),
  }});
  const { useCart } = await import("../../store/cart");
  const cart = useCart.getState;
  cart().add(products[0]);
  cart().add(products[0]);
  assert.equal(cart().items[0].quantity,2);
  const saved = storage.get("quanta-cart")!;
  cart().clear();
  storage.set("quanta-cart",saved);
  await useCart.persist.rehydrate();
  assert.equal(cart().items[0].quantity,2);
  cart().remove(products[0].id);
  assert.equal(cart().items.length,0);
});

