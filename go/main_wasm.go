//go:build js && wasm

package main

import "syscall/js"

func productFromJS(val js.Value) Product {
	if val.IsUndefined() || val.IsNull() {
		return Product{}
	}
	getStr := func(key string) string {
		v := val.Get(key)
		if v.IsUndefined() || v.IsNull() {
			return ""
		}
		return v.String()
	}
	getInt := func(key string) int {
		v := val.Get(key)
		if v.IsUndefined() || v.IsNull() {
			return 0
		}
		return v.Int()
	}
	getBool := func(key string) bool {
		v := val.Get(key)
		if v.IsUndefined() || v.IsNull() {
			return false
		}
		return v.Bool()
	}
	return Product{
		ID:        getInt("id"),
		SKU:       getStr("sku"),
		Name:      getStr("name"),
		Price:     getInt("price"),
		OldPrice:  getInt("oldPrice"),
		Badge:     getStr("badge"),
		Available: getBool("available"),
	}
}

func main() {
	api := js.Global().Get("Object").New()

	api.Set("formatPrice", js.FuncOf(func(this js.Value, args []js.Value) any {
		if len(args) == 0 {
			return FormatPrice(0)
		}
		return FormatPrice(args[0].Int())
	}))

	api.Set("calculateDiscount", js.FuncOf(func(this js.Value, args []js.Value) any {
		price, second := 0, 0
		if len(args) > 0 && !args[0].IsUndefined() && !args[0].IsNull() {
			price = args[0].Int()
		}
		if len(args) > 1 && !args[1].IsUndefined() && !args[1].IsNull() {
			second = args[1].Int()
		}
		res := CalculateDiscount(price, second)
		obj := js.Global().Get("Object").New()
		obj.Set("amount", res.Amount)
		obj.Set("percent", res.Percent)
		obj.Set("finalPrice", res.FinalPrice)
		return obj
	}))

	api.Set("getProductStatus", js.FuncOf(func(this js.Value, args []js.Value) any {
		if len(args) == 0 {
			return GetProductStatus(Product{})
		}
		return GetProductStatus(productFromJS(args[0]))
	}))

	api.Set("getProductSummary", js.FuncOf(func(this js.Value, args []js.Value) any {
		if len(args) == 0 {
			return ""
		}
		return GetProductSummary(productFromJS(args[0]))
	}))

	js.Global().Set("GoPricing", api)

	console := js.Global().Get("console")
	console.Call("groupCollapsed", "CoreMirea — проверка Go-функций (WebAssembly)")
	for _, item := range SampleProducts() {
		discount := CalculateDiscount(item.Price, item.OldPrice)
		entry := js.Global().Get("Object").New()
		entry.Set("sku", item.SKU)
		entry.Set("formattedPrice", FormatPrice(item.Price))
		dObj := js.Global().Get("Object").New()
		dObj.Set("amount", discount.Amount)
		dObj.Set("percent", discount.Percent)
		dObj.Set("finalPrice", discount.FinalPrice)
		entry.Set("discount", dObj)
		entry.Set("status", GetProductStatus(item))
		entry.Set("summary", GetProductSummary(item))
		console.Call("log", entry)
	}
	console.Call("groupEnd")

	// Держим Go WebAssembly рантайм активным для интерактивных вызовов GoPricing.* из консоли
	select {}
}
